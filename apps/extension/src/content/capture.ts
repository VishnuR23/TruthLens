import type { CaptureResponse, Message, PageCapture, PageSpan } from '../messages.js';

/**
 * Reads visible text and the current selection out of a page.
 *
 * Injected into the active tab on a user gesture rather than declared against <all_urls>, so
 * the extension needs no host permissions.
 *
 * It reads the page's text and it never restructures it. Highlighting uses the CSS Custom
 * Highlight API, which paints ranges without touching the node tree — wrapping spans around
 * text breaks React reconciliation, contenteditable, and any page that holds its own Range
 * objects (ADR-016). The single write to the document is one <style> element carrying the
 * ::highlight rule, appended once. Nothing in this file may start mutating text nodes.
 */

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'HEAD']);

/** Whether an element renders at all. Cached: getComputedStyle is the expensive part here. */
function makeVisibilityTest(): (element: Element) => boolean {
  const cache = new Map<Element, boolean>();
  return function visible(element: Element): boolean {
    const cached = cache.get(element);
    if (cached !== undefined) return cached;

    let result: boolean;
    if (SKIP_TAGS.has(element.tagName)) {
      result = false;
    } else {
      const style = getComputedStyle(element);
      result =
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        style.visibility !== 'collapse' &&
        (element.parentElement === null || visible(element.parentElement));
    }
    cache.set(element, result);
    return result;
  };
}

/** Nearest ancestor that is not laid out inline, used to decide where a line break belongs. */
function nearestBlock(element: Element, blockCache: Map<Element, Element>): Element {
  const cached = blockCache.get(element);
  if (cached !== undefined) return cached;
  const found =
    element.parentElement === null || !getComputedStyle(element).display.startsWith('inline')
      ? element
      : nearestBlock(element.parentElement, blockCache);
  blockCache.set(element, found);
  return found;
}

interface Extracted {
  readonly text: string;
  /** Text nodes in document order with their start offset in `text`. */
  readonly nodes: ReadonlyArray<{ node: Text; start: number }>;
}

function extractVisibleText(): Extracted {
  const isVisible = makeVisibilityTest();
  const blockCache = new Map<Element, Element>();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => {
      const parent = node.parentElement;
      if (parent === null || !isVisible(parent)) return NodeFilter.FILTER_REJECT;
      return (node as Text).data.trim() === ''
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT;
    },
  });

  const nodes: Array<{ node: Text; start: number }> = [];
  let text = '';
  let lastBlock: Element | null = null;

  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const textNode = node as Text;
    const parent = textNode.parentElement;
    if (parent === null) continue;

    // A line break between blocks keeps a heading from running into the paragraph below it.
    const block = nearestBlock(parent, blockCache);
    if (lastBlock !== null && block !== lastBlock) text += '\n';
    lastBlock = block;

    nodes.push({ node: textNode, start: text.length });
    text += textNode.data;
  }

  return { text, nodes };
}

/** The selection expressed as offsets into the extracted text, or null if there isn't one. */
function selectionRange(
  extracted: Extracted,
  range: Range
): { start: number; end: number } | null {
  const touched = extracted.nodes.filter((entry) => range.intersectsNode(entry.node));
  const first = touched[0];
  const last = touched[touched.length - 1];
  if (first === undefined || last === undefined) return null;

  const start = first.start + (range.startContainer === first.node ? range.startOffset : 0);
  const end =
    last.start + (range.endContainer === last.node ? range.endOffset : last.node.data.length);
  return end > start ? { start, end } : null;
}

/** The page's own claim about when it was published. Unverified by design. */
function declaredPublishedAt(): string | null {
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[property="article:published_time"], meta[name="date"], meta[itemprop="datePublished"]'
  );
  if (meta?.content) return meta.content;
  return document.querySelector<HTMLTimeElement>('time[datetime]')?.dateTime ?? null;
}

/**
 * The last extraction, kept so a highlight request can be mapped back to text nodes without
 * walking the document again. If the page changed underneath it, the ranges are stale and the
 * offsets simply will not resolve — the highlight comes out short rather than wrong, because
 * every range is built from the recorded node and offset rather than by searching for text.
 */
let lastExtracted: Extracted | null = null;

const HIGHLIGHT_NAME = 'truthlens-finding';
const STYLE_ID = 'truthlens-highlight-style';

function ensureHighlightStyle(): void {
  if (document.getElementById(STYLE_ID) !== null) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  // Background only, and a background the page's own text colour stays readable against in
  // both light and dark. No colour here means anything; it marks a location.
  style.textContent = `::highlight(${HIGHLIGHT_NAME}) { background-color: rgba(255, 214, 0, 0.38); }`;
  document.head.append(style);
}

/** A raw-text offset resolved to the text node and node offset that contain it. */
function locate(extracted: Extracted, offset: number): { node: Text; offset: number } | null {
  for (let i = extracted.nodes.length - 1; i >= 0; i -= 1) {
    const entry = extracted.nodes[i]!;
    if (entry.start <= offset && offset <= entry.start + entry.node.data.length) {
      return { node: entry.node, offset: offset - entry.start };
    }
  }
  return null;
}

function highlight(spans: readonly PageSpan[]): void {
  // Feature-detected rather than assumed: the API is Chrome 105+, and an older browser should
  // simply not highlight instead of throwing inside a page it does not own.
  if (typeof CSS === 'undefined' || !('highlights' in CSS)) return;

  if (spans.length === 0) {
    CSS.highlights.delete(HIGHLIGHT_NAME);
    return;
  }

  const extracted = lastExtracted;
  if (extracted === null) return;

  const ranges: Range[] = [];
  for (const span of spans) {
    const from = locate(extracted, span.start);
    const to = locate(extracted, span.end);
    if (from === null || to === null) continue;
    const range = document.createRange();
    try {
      range.setStart(from.node, from.offset);
      range.setEnd(to.node, to.offset);
    } catch {
      continue; // The page moved under us. Skip this span rather than throw.
    }
    if (!range.collapsed) ranges.push(range);
  }

  if (ranges.length === 0) {
    CSS.highlights.delete(HIGHLIGHT_NAME);
    return;
  }

  ensureHighlightStyle();
  CSS.highlights.set(HIGHLIGHT_NAME, new Highlight(...ranges));
  ranges[0]!.startContainer.parentElement?.scrollIntoView({
    block: 'center',
    behavior: 'smooth',
  });
}

function capture(): CaptureResponse {
  const selection = window.getSelection();
  if (selection === null || selection.rangeCount === 0 || selection.isCollapsed) {
    return { ok: false, reason: 'no-selection' };
  }

  const extracted = extractVisibleText();
  lastExtracted = extracted;
  const range = selectionRange(extracted, selection.getRangeAt(0));
  if (range === null) return { ok: false, reason: 'selection-empty' };

  const page: PageCapture = {
    url: location.href,
    title: document.title,
    declaredPublishedAt: declaredPublishedAt(),
    text: extracted.text,
    selection: range,
  };
  return { ok: true, capture: page };
}

declare global {
  interface Window {
    __truthLensCaptureReady?: true;
  }
}

// Injected once per page, but the user can trigger analysis repeatedly, so guard against
// stacking up listeners on a page that has already been captured.
if (window.__truthLensCaptureReady !== true) {
  window.__truthLensCaptureReady = true;
  chrome.runtime.onMessage.addListener(
    (message: Message, _sender, sendResponse: (response: CaptureResponse) => void) => {
      if (message.type === 'highlight-spans') {
        highlight(message.spans);
        return false;
      }
      if (message.type !== 'capture-selection') return false;
      sendResponse(capture());
      return false;
    }
  );
}
