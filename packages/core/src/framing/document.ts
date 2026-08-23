import { normalizeText, type NormalizedText } from '../text/normalize.js';

/**
 * The shared view of a text that every framing detector reads.
 *
 * Two ways to build one. `lexicalDocument` uses a rule-based sentence splitter and no
 * part-of-speech information; it is the fallback path, it is fast, and detectors that need
 * grammatical evidence deliberately produce less on it rather than guessing. `modelDocument`
 * adds wink-nlp's tokeniser, lemmatiser, and tagger.
 *
 * Offsets throughout are into the *normalised* text, because that is the coordinate system
 * anchors live in (see ADR-008). A detector never sees the raw page.
 */

export interface FramingToken {
  readonly value: string;
  /** Lowercased, punctuation-stripped surface form. */
  readonly normal: string;
  readonly lemma: string;
  /** Universal POS tag from wink-nlp. */
  readonly pos: string;
  readonly start: number;
  readonly end: number;
  readonly sentence: number;
}

export interface FramingSentence {
  readonly index: number;
  readonly start: number;
  readonly end: number;
  /** Half-open range into `FramingDocument.tokens`. Empty on the lexical path. */
  readonly firstToken: number;
  readonly lastToken: number;
}

export interface FramingDocument {
  readonly text: string;
  readonly normalized: NormalizedText;
  readonly sentences: readonly FramingSentence[];
  /** Empty on the lexical path, which has no tagger. */
  readonly tokens: readonly FramingToken[];
  readonly wordCount: number;
  readonly mode: 'lexical' | 'model';
}

/**
 * Abbreviations that end in a full stop without ending a sentence. Short and deliberate:
 * a long list here buys little and costs a scan per candidate boundary.
 */
const ABBREVIATIONS = new Set([
  'mr',
  'mrs',
  'ms',
  'dr',
  'prof',
  'sr',
  'jr',
  'st',
  'rev',
  'hon',
  'gen',
  'col',
  'lt',
  'sgt',
  'capt',
  'inc',
  'ltd',
  'co',
  'corp',
  'plc',
  'dept',
  'est',
  'fig',
  'vol',
  'no',
  'pp',
  'ed',
  'eds',
  'al',
  'etc',
  'vs',
  'approx',
  'ca',
  'cf',
  'e.g',
  'i.e',
  'a.m',
  'p.m',
  'u.s',
  'u.k',
  'jan',
  'feb',
  'mar',
  'apr',
  'jun',
  'jul',
  'aug',
  'sep',
  'sept',
  'oct',
  'nov',
  'dec',
]);

const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu;

export const countWords = (text: string): number => (text.match(WORD) ?? []).length;

/**
 * Splits into sentences at `.`, `!`, `?`, and newline, refusing boundaries that follow a known
 * abbreviation, sit inside a number ("240,000. 5"), or precede a lowercase continuation.
 */
export function splitSentences(text: string): Array<{ start: number; end: number }> {
  const spans: Array<{ start: number; end: number }> = [];
  let start = 0;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]!;
    if (char !== '.' && char !== '!' && char !== '?' && char !== '\n') continue;

    // Consume a run of terminators and any closing quote or bracket that belongs to them.
    let end = i + 1;
    while (end < text.length && '.!?"\')]”’'.includes(text[end]!)) end += 1;

    const next = text.slice(end).match(/\S/);
    const nextChar = next?.[0] ?? '';

    if (char === '.') {
      const before =
        text
          .slice(start, i)
          .match(/([\p{L}\p{N}.]+)$/u)?.[1]
          ?.toLowerCase() ?? '';
      if (ABBREVIATIONS.has(before)) continue;
      // A single capital before a full stop is an initial: "J. Smith".
      if (/^\p{Lu}$/u.test(before)) continue;
      // Decimal or thousands separator with no space: not a boundary.
      if (/\d$/.test(before) && /^\d/.test(text.slice(end).trimStart())) continue;
      // A lowercase continuation means the full stop was not terminal.
      if (nextChar !== '' && /\p{Ll}/u.test(nextChar)) continue;
    }

    const span = { start, end };
    if (text.slice(span.start, span.end).trim() !== '') spans.push(span);
    start = end;
    i = end - 1;
  }

  if (text.slice(start).trim() !== '') spans.push({ start, end: text.length });
  return spans.map((span) => trim(text, span));
}

/** Tightens a span onto non-whitespace, so an anchor never starts or ends on a space. */
function trim(
  text: string,
  span: { start: number; end: number }
): { start: number; end: number } {
  let { start, end } = span;
  while (start < end && /\s/.test(text[start]!)) start += 1;
  while (end > start && /\s/.test(text[end - 1]!)) end -= 1;
  return { start, end };
}

/** The no-model path. Runs with no tagger, and detectors that need one produce less. */
export function lexicalDocument(raw: string): FramingDocument {
  const normalized = normalizeText(raw);
  const sentences = splitSentences(normalized.text).map((span, index) => ({
    index,
    start: span.start,
    end: span.end,
    firstToken: 0,
    lastToken: 0,
  }));

  return {
    text: normalized.text,
    normalized,
    sentences,
    tokens: [],
    wordCount: countWords(normalized.text),
    mode: 'lexical',
  };
}

/**
 * Shape of the wink-nlp pieces we use, declared here so that `packages/core` stays free of a
 * hard dependency on the library's own types and so the tagger can be faked in tests.
 */
export interface Tagger {
  /** Token surface forms, in document order. */
  values: readonly string[];
  lemmas: readonly string[];
  posTags: readonly string[];
  /** Whitespace preceding each token; wink-nlp exposes no character offsets directly. */
  precedingSpaces: readonly string[];
  /** Half-open token ranges, one per sentence. */
  sentenceTokenSpans: ReadonlyArray<readonly [number, number]>;
}

/**
 * The tagged path.
 *
 * Takes a factory rather than a `Tagger` so that the tagger is always run on the *normalised*
 * text. Tagging the raw text and then reporting offsets against the normalised one produces
 * spans that drift by however many characters normalisation removed — which is silent until a
 * sentence near the end of a long document points past the end of the string.
 *
 * Character offsets are reconstructed by walking the preceding-whitespace lengths, which
 * reproduces the input exactly. That is asserted in the tests, because every anchor in the
 * panel is built on it.
 */
export function modelDocument(raw: string, tag: (text: string) => Tagger): FramingDocument {
  const normalized = normalizeText(raw);
  const { values, lemmas, posTags, precedingSpaces, sentenceTokenSpans } = tag(normalized.text);

  const sentenceOfToken = new Map<number, number>();
  sentenceTokenSpans.forEach(([from, to], index) => {
    for (let t = from; t <= to; t += 1) sentenceOfToken.set(t, index);
  });

  const tokens: FramingToken[] = [];
  let at = 0;
  for (let i = 0; i < values.length; i += 1) {
    at += precedingSpaces[i]?.length ?? 0;
    const value = values[i]!;
    tokens.push({
      value,
      normal: value.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''),
      lemma: (lemmas[i] ?? value).toLowerCase(),
      pos: posTags[i] ?? 'X',
      start: at,
      end: at + value.length,
      sentence: sentenceOfToken.get(i) ?? 0,
    });
    at += value.length;
  }

  const sentences: FramingSentence[] = sentenceTokenSpans.map(([from, to], index) => ({
    index,
    start: tokens[from]?.start ?? 0,
    end: tokens[to]?.end ?? normalized.text.length,
    firstToken: from,
    lastToken: to,
  }));

  return {
    text: normalized.text,
    normalized,
    sentences: sentences.length > 0 ? sentences : lexicalDocument(raw).sentences,
    tokens,
    wordCount: tokens.filter((token) => token.normal !== '').length,
    mode: 'model',
  };
}

/** The sentence containing an offset, for reporting a finding with the clause it sits in. */
export function sentenceAt(doc: FramingDocument, offset: number): FramingSentence | undefined {
  return doc.sentences.find((s) => offset >= s.start && offset < s.end);
}

/** Tokens of one sentence. Empty on the lexical path. */
export function tokensOf(
  doc: FramingDocument,
  sentence: FramingSentence
): readonly FramingToken[] {
  if (doc.tokens.length === 0) return [];
  return doc.tokens.slice(sentence.firstToken, sentence.lastToken + 1);
}
