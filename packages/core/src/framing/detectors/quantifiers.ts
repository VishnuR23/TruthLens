import {
  QUANTIFIER_EXPLANATION,
  VAGUE_QUANTIFIERS,
  type QuantifierKind,
} from '@truthlens/lexicons';
import type { Finding } from '@truthlens/shared';

import { sentenceAt, type FramingDocument } from '../document.js';
import { findAnyPhrase, makeFinding } from '../match.js';

/**
 * Vague quantifiers, reported with the sentence they modify.
 *
 * The sentence matters more than the phrase here. "A number of residents" tells a reader
 * nothing on its own; "a number of residents submitted objections during the consultation"
 * shows them exactly what is unquantified and lets them decide whether it should have been.
 *
 * A quantifier immediately followed by a figure is not vague — "up to 240,000 tonnes" states
 * a bound. Those are dropped.
 */

export interface QuantifierResult {
  readonly findings: readonly Finding[];
  readonly count: number;
}

const FOLLOWED_BY_FIGURE =
  /^\s*(?:[\p{Sc}]?\d|one|two|three|four|five|six|seven|eight|nine|ten)/iu;

export function detectVagueQuantifiers(doc: FramingDocument): QuantifierResult {
  const hits = findAnyPhrase(doc.text, VAGUE_QUANTIFIERS).filter(
    (hit) => !FOLLOWED_BY_FIGURE.test(doc.text.slice(hit.end, hit.end + 12))
  );

  const byKind = new Map<QuantifierKind, typeof hits>();
  for (const hit of hits) {
    const existing = byKind.get(hit.cue.kind);
    if (existing === undefined) byKind.set(hit.cue.kind, [hit]);
    else existing.push(hit);
  }

  const findings: Finding[] = [...byKind.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .map(([kind, matches]) =>
      makeFinding(doc, {
        detector: 'quantifier-vagueness',
        technique: kind.replace(/-/g, ' '),
        explanation: QUANTIFIER_EXPLANATION[kind],
        docsAnchor: 'detectors#quantifier-vagueness',
        spans: matches.flatMap((match) => {
          const sentence = sentenceAt(doc, match.start);
          return sentence === undefined
            ? [{ start: match.start, end: match.end }]
            : [
                { start: match.start, end: match.end },
                { start: sentence.start, end: sentence.end },
              ];
        }),
      })
    );

  return { findings, count: hits.length };
}
