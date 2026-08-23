import type { Analysis } from '@truthlens/shared';

/**
 * The message protocol between the three extension contexts. Everything crossing a context
 * boundary is one of these shapes, so a page cannot invent a message the extension acts on:
 * the service worker checks `type` against this closed set and ignores anything else.
 */

/** A span of the page's raw extracted text. Raw, not normalised, because the DOM is raw. */
export interface PageSpan {
  readonly start: number;
  readonly end: number;
}

/** Raw text extracted from a page, with the selection expressed as offsets into it. */
export interface PageCapture {
  readonly url: string;
  readonly title: string;
  /** Whatever the page declares. Unverified, and used only to resolve relative dates. */
  readonly declaredPublishedAt: string | null;
  /** Visible text, script and style and hidden elements excluded. */
  readonly text: string;
  /** Offsets into `text`, in raw (un-normalised) coordinates. */
  readonly selection: { readonly start: number; readonly end: number } | null;
}

export type CaptureFailure =
  | 'no-selection'
  | 'selection-empty'
  | 'no-active-tab'
  | 'restricted-page'
  | 'script-not-reachable';

export type CaptureResponse =
  | { readonly ok: true; readonly capture: PageCapture }
  | { readonly ok: false; readonly reason: CaptureFailure };

/** Service worker to the analysis state a panel renders. */
export type PanelState =
  | { readonly status: 'idle' }
  | { readonly status: 'working'; readonly url: string }
  | {
      readonly status: 'ready';
      readonly analysis: Analysis;
      /**
       * Where each finding sits in the page, by finding id.
       *
       * Kept beside the analysis rather than inside it: the schema is a closed shape with no
       * room for browser coordinates, and an exported analysis should not carry offsets that
       * are only meaningful against one rendering of one page at one moment.
       */
      readonly highlights: Readonly<Record<string, readonly PageSpan[]>>;
    }
  | { readonly status: 'failed'; readonly reason: CaptureFailure };

export type Message =
  /** Service worker -> capture script, asking for the current selection. */
  | { readonly type: 'capture-selection' }
  /** Side panel -> service worker, on mount, because the panel may open after work finished. */
  | { readonly type: 'get-panel-state'; readonly tabId: number }
  /** Service worker -> side panel, when state changes while the panel is open. */
  | { readonly type: 'panel-state'; readonly tabId: number; readonly state: PanelState }
  /**
   * Side panel -> capture script. An empty list clears the highlight.
   *
   * Offsets only. The panel never sends text to be searched for, so a page cannot be made to
   * mark up something the user never selected.
   */
  | { readonly type: 'highlight-spans'; readonly spans: readonly PageSpan[] };

export const isMessage = (value: unknown): value is Message =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as { type?: unknown }).type === 'string';
