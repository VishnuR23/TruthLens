import type { Finding } from '@truthlens/shared';

import { uuidv7 } from '../id/uuidv7.js';
import { buildAnchor } from '../text/anchor.js';
import type { FramingDocument } from './document.js';

/** A located cue: where it is, and what it was. */
export interface Hit {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

const BOUNDARY = /[\p{L}\p{N}]/u;

const isWordChar = (char: string | undefined): boolean =>
  char !== undefined && BOUNDARY.test(char);

/**
 * Finds a phrase on whole-word boundaries, case-insensitively.
 *
 * Deliberately not a regex built from the cue: cue lists contain hyphens, apostrophes, and
 * full stops, and escaping them correctly for every entry is the kind of thing that works
 * until one entry does not.
 */
export function findPhrase(text: string, phrase: string): Hit[] {
  const haystack = text.toLowerCase();
  const needle = phrase.toLowerCase();
  const hits: Hit[] = [];

  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + 1)) {
    const before = haystack[at - 1];
    const after = haystack[at + needle.length];
    if (isWordChar(before) || isWordChar(after)) continue;
    hits.push({ start: at, end: at + needle.length, text: text.slice(at, at + needle.length) });
  }
  return hits;
}

/** Finds any of several phrases, longest first so "a growing number" beats "many". */
export function findAnyPhrase<T extends { text: string }>(
  text: string,
  cues: readonly T[]
): Array<Hit & { cue: T }> {
  const ordered = [...cues].sort((a, b) => b.text.length - a.text.length);
  const hits: Array<Hit & { cue: T }> = [];
  const claimed: Array<[number, number]> = [];

  for (const cue of ordered) {
    for (const hit of findPhrase(text, cue.text)) {
      if (claimed.some(([s, e]) => hit.start < e && hit.end > s)) continue;
      claimed.push([hit.start, hit.end]);
      hits.push({ ...hit, cue });
    }
  }
  return hits.sort((a, b) => a.start - b.start);
}

/**
 * Builds a finding from one or more spans.
 *
 * Every finding carries the spans that produced it. That is the whole contract of this panel:
 * a claim about the writing that a reader can check against the writing in one glance.
 */
export function makeFinding(
  doc: FramingDocument,
  finding: {
    detector: Finding['detector'];
    technique: string;
    explanation: string;
    docsAnchor: string;
    spans: ReadonlyArray<{ start: number; end: number }>;
  }
): Finding {
  return {
    id: uuidv7(),
    detector: finding.detector,
    technique: finding.technique,
    anchors: finding.spans.map((span) => buildAnchor(doc.normalized, span.start, span.end)),
    explanation: finding.explanation,
    docsAnchor: finding.docsAnchor,
    implementation: doc.mode === 'model' ? 'model' : 'lexical',
  };
}

/** Density per thousand words — the unit every reported distribution uses. */
export const perThousandWords = (count: number, wordCount: number): number =>
  wordCount === 0 ? 0 : (count / wordCount) * 1000;
