import {
  buildAnchor,
  hashNormalized,
  normalizeText,
  toNormalizedRange,
} from '@veritas-lens/core';
import type { SelectionTarget } from '@veritas-lens/shared';

import { stubAnalysisFor } from '../fixtures/stub-pipeline.js';
import type { PageCapture } from '../messages.js';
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

const MENU_ID = 'veritas-lens.analyze-selection';

/**
 * Turns a raw page capture into the SelectionTarget the schema describes.
 *
 * The offsets that arrive from the DOM are in raw coordinates; anchors and the content hash
 * are in normalised ones, so everything downstream compares like with like (ADR-008). The
 * hash covers the whole page rather than the selection, so that a later visit can tell that
 * the article changed underneath an exported analysis.
 */
async function buildTarget(capture: PageCapture): Promise<SelectionTarget> {
  if (capture.selection === null) throw new Error('buildTarget called without a selection');

  const normalized = normalizeText(capture.text);
  const range = toNormalizedRange(normalized, capture.selection.start, capture.selection.end);
  const selected = normalized.text.slice(range.start, range.end);

  return {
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

  const target = await buildTarget(captured.capture);
  await setPanelState(tabId, { status: 'ready', analysis: stubAnalysisFor(target) });
}

chrome.runtime.onInstalled.addListener(() => {
  createAnalyzeSelectionMenu(MENU_ID);
  void openPanelOnActionClick();
});

onAnalyzeRequested((tabId) => {
  void analyze(tabId).catch((error: unknown) => {
    // A failure here is the extension's fault, not the page's. The panel says so rather than
    // showing an empty result, which would read as "we looked and found nothing".
    console.error('veritas-lens: analysis failed', error);
    void setPanelState(tabId, { status: 'failed', reason: 'script-not-reachable' });
  });
});

onPanelStateRequested(getPanelState);
clearPanelStateOnTabClose();
