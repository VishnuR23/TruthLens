import type { CaptureResponse, Message, PageSpan, PanelState } from '../messages.js';

/**
 * Every chrome.* call in this extension. Nothing else imports the chrome namespace, so the
 * React app and the analysis code stay ordinary TypeScript, and porting to Firefox in Phase 7
 * means rewriting this file rather than hunting through the UI (ADR-007).
 *
 * Firefox has sidebar_action rather than sidePanel, a different lifecycle, event pages rather
 * than service workers, and no offscreen documents. That is why this file exists, and it is a
 * seam with one implementation, not an abstraction layer with a registry.
 */

/** Emitted at a stable path by the emitCaptureScript plugin in vite.config.ts. */
const CAPTURE_SCRIPT = 'capture.js';

export async function activeTabId(): Promise<number | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id ?? null;
}

export function openSidePanel(tabId: number): Promise<void> {
  // Requires a user gesture, which is why only the context menu and the keyboard command
  // reach this. Auto-analysis, when it arrives, cannot open the panel on its own.
  return chrome.sidePanel.open({ tabId });
}

export function openPanelOnActionClick(): Promise<void> {
  return chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
}

export function createAnalyzeSelectionMenu(id: string): void {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id, title: 'Analyze selection', contexts: ['selection'] });
  });
}

export function onAnalyzeRequested(handler: (tabId: number) => void): void {
  chrome.contextMenus.onClicked.addListener((_info, tab) => {
    if (tab?.id !== undefined) handler(tab.id);
  });
  chrome.commands.onCommand.addListener((command) => {
    if (command !== 'analyze-selection') return;
    void activeTabId().then((tabId) => {
      if (tabId !== null) handler(tabId);
    });
  });
}

/**
 * Injects the capture script and asks it for the selection.
 *
 * Injection happens under activeTab, so it is scoped to this tab and this gesture. Chrome
 * refuses on its own pages and on the Web Store; that rejection is reported as a state the
 * panel renders rather than swallowed.
 */
export async function requestCapture(tabId: number): Promise<CaptureResponse> {
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: [CAPTURE_SCRIPT] });
  } catch {
    return { ok: false, reason: 'restricted-page' };
  }
  try {
    const message: Message = { type: 'capture-selection' };
    return await chrome.tabs.sendMessage<Message, CaptureResponse>(tabId, message);
  } catch {
    return { ok: false, reason: 'script-not-reachable' };
  }
}

/**
 * Asks the page to paint (or, with an empty list, to clear) a highlight.
 *
 * Fire-and-forget: if the tab navigated away, or the capture script is no longer there, the
 * highlight simply does not appear. Nothing else in the panel depends on it.
 */
export function highlightInPage(tabId: number, spans: readonly PageSpan[]): void {
  const message: Message = { type: 'highlight-spans', spans };
  chrome.tabs.sendMessage(tabId, message).catch(() => undefined);
}

const stateKey = (tabId: number): string => `panel-state:${tabId}`;

/**
 * Panel state lives in storage.session: it is cleared when the browser closes, never written
 * to disk, and survives the service worker being torn down between the gesture and the panel
 * finishing its first render.
 */
export async function setPanelState(tabId: number, state: PanelState): Promise<void> {
  await chrome.storage.session.set({ [stateKey(tabId)]: state });
  const message: Message = { type: 'panel-state', tabId, state };
  // Fails harmlessly when no panel is listening yet; the panel asks on mount instead.
  chrome.runtime.sendMessage(message).catch(() => undefined);
}

export async function getPanelState(tabId: number): Promise<PanelState> {
  const key = stateKey(tabId);
  const stored = await chrome.storage.session.get(key);
  return (stored[key] as PanelState | undefined) ?? { status: 'idle' };
}

export function clearPanelStateOnTabClose(): void {
  chrome.tabs.onRemoved.addListener((tabId) => {
    void chrome.storage.session.remove(stateKey(tabId));
  });
}

/** Service-worker side of the request the panel makes when it mounts. */
export function onPanelStateRequested(handler: (tabId: number) => Promise<PanelState>): void {
  chrome.runtime.onMessage.addListener((message: Message, _sender, sendResponse) => {
    if (message.type !== 'get-panel-state') return false;
    void handler(message.tabId).then(sendResponse);
    return true; // response is asynchronous
  });
}

/** Panel side: ask for the current state, then subscribe to changes. */
export async function fetchPanelState(tabId: number): Promise<PanelState> {
  const message: Message = { type: 'get-panel-state', tabId };
  return chrome.runtime.sendMessage<Message, PanelState>(message);
}

export function subscribeToPanelState(
  tabId: number,
  handler: (state: PanelState) => void
): () => void {
  const listener = (message: Message): void => {
    if (message.type === 'panel-state' && message.tabId === tabId) {
      handler(message.state);
    }
  };
  chrome.runtime.onMessage.addListener(listener);
  return () => {
    chrome.runtime.onMessage.removeListener(listener);
  };
}
