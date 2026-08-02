import type { Anchor } from '@veritas-lens/shared';

import type { NormalizedText } from './normalize.js';

/**
 * How much surrounding text a TextQuoteSelector carries. The W3C model does not fix a
 * length; 32 characters is enough to disambiguate a repeated phrase in an article without
 * making an exported analysis carry a copy of the page.
 */
export const CONTEXT_CHARS = 32;

/**
 * Builds a W3C Web Annotation anchor for a range of normalised text.
 *
 * `quote` is what makes an anchor durable: `position` is recorded as an optimisation, but a
 * page that re-renders or is visited later will invalidate offsets long before it invalidates
 * the sentence itself. Both are in normalised coordinates, so re-anchoring on a later visit
 * runs the same normaliser and compares like with like.
 */
export function buildAnchor(normalized: NormalizedText, start: number, end: number): Anchor {
  const { text } = normalized;
  if (start < 0 || end > text.length || start >= end) {
    throw new RangeError(`anchor range ${start}..${end} is empty or outside the text`);
  }

  return {
    quote: {
      exact: text.slice(start, end),
      prefix: text.slice(Math.max(0, start - CONTEXT_CHARS), start),
      suffix: text.slice(end, Math.min(text.length, end + CONTEXT_CHARS)),
    },
    position: { start, end },
  };
}
