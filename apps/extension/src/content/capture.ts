import type { CaptureResponse, Message, PageCapture } from '../messages.js';

/**
 * Reads visible text and the current selection out of a page.
 *
 * Injected into the active tab on a user gesture rather than declared against <all_urls>, so
 * the extension needs no host permissions. It reads; it never writes. Highlighting arrives in
 * Phase 2 as an overlay layer, because mutating page nodes breaks React and contenteditable
 * (ADR-016), and nothing in this file may start doing that.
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

function capture(): CaptureResponse {
  const selection = window.getSelection();
  if (selection === null || selection.rangeCount === 0 || selection.isCollapsed) {
    return { ok: false, reason: 'no-selection' };
  }

  const extracted = extractVisibleText();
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
    __veritasLensCaptureReady?: true;
  }
}

// Injected once per page, but the user can trigger analysis repeatedly, so guard against
// stacking up listeners on a page that has already been captured.
if (window.__veritasLensCaptureReady !== true) {
  window.__veritasLensCaptureReady = true;
  chrome.runtime.onMessage.addListener(
    (message: Message, _sender, sendResponse: (response: CaptureResponse) => void) => {
      if (message.type !== 'capture-selection') return false;
      sendResponse(capture());
      return false;
    }
  );
}
