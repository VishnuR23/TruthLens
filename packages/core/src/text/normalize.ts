/**
 * The one text normaliser.
 *
 * Anchoring, content hashing, and (from Phase 3) quote verification all run through this
 * function, and they have to agree, because a quote that fails to match for a typographic
 * reason is indistinguishable from a fabricated one. ADR-008 defines the pipeline:
 *
 *   NFKC -> fold quote/apostrophe/dash variants -> strip zero-width and soft hyphens
 *        -> collapse whitespace runs to a single space -> trim
 *
 * It also returns an index map back to the raw string, so a match found in normalised space
 * can always be reported in the coordinates of the original document. Without that, a
 * verified quote could not be pointed at, and the reader could not check us.
 *
 * Normalisation is applied per grapheme cluster rather than per code unit. Per-code-unit
 * NFKC would leave "e" + U+0301 unjoined while a document containing a precomposed "é"
 * normalised to the same text, and the two would not match.
 */

/**
 * Characters that occupy no visual space: soft hyphen, zero-width space, ZWNJ, ZWJ, word
 * joiner, and BOM. Written as escapes and as an alternation rather than a character class —
 * the literal characters are invisible in a source file, which is exactly the property that
 * makes them useful for smuggling text past a reader.
 */
const INVISIBLE = /\u00AD|\u200B|\u200C|\u200D|\u2060|\uFEFF/gu;

const FOLD = new Map<string, string>([
  // Apostrophes and single quotes.
  ['‘', "'"],
  ['’', "'"],
  ['‚', "'"],
  ['‛', "'"],
  ['′', "'"],
  ['´', "'"],
  ['`', "'"],
  // Double quotes.
  ['“', '"'],
  ['”', '"'],
  ['„', '"'],
  ['‟', '"'],
  ['″', '"'],
  ['«', '"'],
  ['»', '"'],
  // Dashes and minus.
  ['‐', '-'],
  ['‑', '-'],
  ['‒', '-'],
  ['–', '-'],
  ['—', '-'],
  ['―', '-'],
  ['−', '-'],
]);

export interface NormalizedText {
  /** The normalised string. */
  readonly text: string;
  /** For each character of `text`, where it starts in the raw input. */
  readonly rawStart: readonly number[];
  /** For each character of `text`, where its source grapheme ends in the raw input. */
  readonly rawEnd: readonly number[];
  /** Length of the raw input, so a range ending at the very end can be expressed. */
  readonly rawLength: number;
}

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

export function normalizeText(raw: string): NormalizedText {
  const chars: string[] = [];
  const rawStart: number[] = [];
  const rawEnd: number[] = [];

  // Deferred so a run of whitespace becomes one space, and a trailing run becomes nothing.
  let pendingSpaceAt: { start: number; end: number } | null = null;

  for (const { segment, index } of segmenter.segment(raw)) {
    const end = index + segment.length;
    const folded = segment.normalize('NFKC').replace(INVISIBLE, '');

    for (const char of folded) {
      if (/\s/u.test(char)) {
        // Leading whitespace is dropped rather than remembered, which is the trim.
        if (chars.length > 0) pendingSpaceAt ??= { start: index, end };
        continue;
      }
      if (pendingSpaceAt !== null) {
        chars.push(' ');
        rawStart.push(pendingSpaceAt.start);
        rawEnd.push(pendingSpaceAt.end);
        pendingSpaceAt = null;
      }
      chars.push(FOLD.get(char) ?? char);
      rawStart.push(index);
      rawEnd.push(end);
    }
  }

  return { text: chars.join(''), rawStart, rawEnd, rawLength: raw.length };
}

/**
 * Maps a half-open range in normalised space back to a half-open range in the raw string.
 * An empty range collapses to a point, which is why `end` reads from the previous character.
 */
export function toRawRange(
  normalized: NormalizedText,
  start: number,
  end: number
): { start: number; end: number } {
  if (start < 0 || end > normalized.text.length || start > end) {
    throw new RangeError(
      `range ${start}..${end} is outside the normalised text of length ${normalized.text.length}`
    );
  }
  if (start === end) {
    const at = normalized.rawStart[start] ?? normalized.rawLength;
    return { start: at, end: at };
  }
  return {
    start: normalized.rawStart[start]!,
    end: normalized.rawEnd[end - 1]!,
  };
}

/**
 * Maps a half-open range in the raw string back to normalised space — the inverse of
 * `toRawRange`, used when a range arrives from the DOM in raw coordinates.
 *
 * Raw offsets that fall on characters normalisation removed (collapsed whitespace, zero-width
 * marks) have no exact counterpart, so each bound moves forward to the first surviving
 * character at or after it. A selection that starts on a space therefore starts on the
 * following word, which is what a reader would have meant.
 */
export function toNormalizedRange(
  normalized: NormalizedText,
  start: number,
  end: number
): { start: number; end: number } {
  if (start < 0 || end > normalized.rawLength || start > end) {
    throw new RangeError(
      `raw range ${start}..${end} is outside the input of length ${normalized.rawLength}`
    );
  }
  return {
    start: firstAtOrAfter(normalized.rawStart, start),
    end: firstAtOrAfter(normalized.rawStart, end),
  };
}

/** Index of the first entry whose raw offset is >= `target`; the array length if none is. */
function firstAtOrAfter(rawStart: readonly number[], target: number): number {
  let low = 0;
  let high = rawStart.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (rawStart[mid]! < target) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** SHA-256 of the normalised text, lowercase hex — the `contentHash` every target carries. */
export async function hashNormalized(raw: string): Promise<string> {
  const bytes = new TextEncoder().encode(normalizeText(raw).text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
