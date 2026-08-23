import {
  buildAnchor,
  hashNormalized,
  normalizeText,
  toNormalizedRange,
  toRawRange,
  type NormalizedText,
} from '@truthlens/core';
import type { Analysis, SelectionTarget } from '@truthlens/shared';

import { analyzeSelection } from '../pipeline/analyze.js';
import type { PageCapture, PageSpan } from '../messages.js';
import {
  clearPanelStateOnTabClose,
  createAnalyzeSelectionMenu,
  getPanelState,
  onAnalyzeRequested,
  onPanelStateRequested,
  openPanelOnActionClick,
  openSidePanel,
  requestCapture,
  setPanelState,
} from '../platform/browser.js';

const MENU_ID = 'TruthLens.analyze-selection';

/**
 * Turns a raw page capture into the SelectionTarget the schema describes.
 *
 * The offsets that arrive from the DOM are in raw coordinates; anchors and the content hash
 * are in normalised ones, so everything downstream compares like with like (ADR-008). The
 * hash covers the whole page rather than the selection, so that a later visit can tell that
 * the article changed underneath an exported analysis.
 */
interface Prepared {
  readonly target: SelectionTarget;
  /** The normalised selection, which is what the detectors read. */
  readonly text: string;
  /** The whole page, normalised, kept so findings can be mapped back to the DOM. */
  readonly page: NormalizedText;
  /** Where the selection starts inside `page`, in normalised coordinates. */
  readonly offset: number;
}

async function buildTarget(capture: PageCapture): Promise<Prepared> {
  if (capture.selection === null) throw new Error('buildTarget called without a selection');

  const normalized = normalizeText(capture.text);
  const range = toNormalizedRange(normalized, capture.selection.start, capture.selection.end);
  const selected = normalized.text.slice(range.start, range.end);

  const target: SelectionTarget = {
    kind: 'selection',
    url: capture.url,
    title: capture.title,
    ...(capture.declaredPublishedAt !== null
      ? { publishedAt: new Date(capture.declaredPublishedAt).toISOString() }
      : {}),
    capturedAt: new Date().toISOString(),
    contentHash: await hashNormalized(capture.text),
    wordCount: selected.split(' ').filter((word) => word !== '').length,
    anchor: buildAnchor(normalized, range.start, range.end),
  };

  // The detectors get the normalised selection, so their offsets are in the same coordinate
  // space as the anchor above and as everything else downstream (ADR-008).
  return { target, text: selected, page: normalized, offset: range.start };
}

/**
 * Finding offsets translated into offsets in the page's raw text, which is what the capture
 * script can turn into DOM ranges.
 *
 * Three coordinate spaces meet here: a finding's anchors are offsets into the normalised
 * *selection*, the selection sits at a known offset inside the normalised *page*, and the DOM
 * is indexed in raw page offsets. Getting this wrong highlights the wrong sentence, which is
 * worse than highlighting nothing, so the conversion happens once, in one place.
 */
function pageSpansFor(
  analysis: Analysis,
  page: NormalizedText,
  offset: number
): Record<string, PageSpan[]> {
  const highlights: Record<string, PageSpan[]> = {};

  for (const finding of analysis.framing.findings) {
    const spans: PageSpan[] = [];
    for (const anchor of finding.anchors) {
      const position = anchor.position;
      if (position === undefined) continue;
      const raw = toRawRange(page, offset + position.start, offset + position.end);
      if (raw.end > raw.start) spans.push(raw);
    }
    if (spans.length > 0) highlights[finding.id] = spans;
  }

  return highlights;
}

async function analyze(tabId: number): Promise<void> {
  await openSidePanel(tabId);

  const tab = await chrome.tabs.get(tabId);
  await setPanelState(tabId, { status: 'working', url: tab.url ?? '' });

  const captured = await requestCapture(tabId);
  if (!captured.ok) {
    await setPanelState(tabId, { status: 'failed', reason: captured.reason });
    return;
  }

  const { target, text, page, offset } = await buildTarget(captured.capture);
  const analysis = analyzeSelection(target, text);
  await setPanelState(tabId, {
    status: 'ready',
    analysis,
    highlights: pageSpansFor(analysis, page, offset),
  });
}

chrome.runtime.onInstalled.addListener(() => {
  createAnalyzeSelectionMenu(MENU_ID);
  void openPanelOnActionClick();
});

onAnalyzeRequested((tabId) => {
  void analyze(tabId).catch((error: unknown) => {
    // A failure here is the extension's fault, not the page's. The panel says so rather than
    // showing an empty result, which would read as "we looked and found nothing".
    console.error('TruthLens: analysis failed', error);
    void setPanelState(tabId, { status: 'failed', reason: 'script-not-reachable' });
  });
});

onPanelStateRequested(getPanelState);
clearPanelStateOnTabClose();
