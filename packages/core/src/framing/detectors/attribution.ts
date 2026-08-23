import { NAMING_MARKERS, REPORTING_VERBS, UNNAMED_SOURCES } from '@truthlens/lexicons';
import type { Finding } from '@truthlens/shared';

import { sentenceAt, tokensOf, type FramingDocument } from '../document.js';
import { findAnyPhrase, makeFinding } from '../match.js';

/**
 * Attribution quality: the ratio of statements a reader could follow up to statements they
 * could not.
 *
 * Each unnamed attribution is surfaced individually, with the sentence it governs, because
 * that is the unit a reader can act on. The ratio is reported as a percentile because one
 * unnamed source means nothing and a page of them means something.
 *
 * This detector is the one with the defect most worth knowing about, recorded in the lexicon's
 * PROVENANCE.md: named attribution is found by proximity of a reporting verb to a proper noun,
 * and part-of-speech taggers recognise non-Western names as proper nouns less reliably. The
 * measure therefore drifts toward reporting non-Western sources as unnamed.
 */

export interface AttributionResult {
  readonly findings: readonly Finding[];
  /** Attributions where a reader could identify who spoke. */
  readonly named: number;
  readonly unnamed: number;
}

export function detectAttribution(doc: FramingDocument): AttributionResult {
  const unnamedHits = findAnyPhrase(
    doc.text,
    UNNAMED_SOURCES.map((text) => ({ text }))
  );

  const named = doc.mode === 'model' ? countNamedAttributions(doc) : 0;

  const findings: Finding[] = unnamedHits.map((hit) => {
    const sentence = sentenceAt(doc, hit.start);
    return makeFinding(doc, {
      detector: 'attribution',
      technique: 'unnamed attribution',
      explanation: `"${hit.text}" credits this to someone a reader cannot identify or contact.`,
      docsAnchor: 'detectors#attribution-quality',
      spans: [
        { start: hit.start, end: hit.end },
        ...(sentence === undefined ? [] : [{ start: sentence.start, end: sentence.end }]),
      ],
    });
  });

  return { findings, named, unnamed: unnamedHits.length };
}

/**
 * A named attribution is a reporting verb whose clause contains a proper noun or a title.
 * Counted per sentence rather than per verb, so "Boateng said ... she added" is one source.
 */
function countNamedAttributions(doc: FramingDocument): number {
  let count = 0;

  for (const sentence of doc.sentences) {
    const tokens = tokensOf(doc, sentence);
    const hasReportingVerb = tokens.some(
      (token) =>
        (token.pos === 'VERB' || token.pos === 'AUX') && REPORTING_VERBS.has(token.lemma)
    );
    if (!hasReportingVerb) continue;

    const hasName = tokens.some(
      (token) => token.pos === 'PROPN' || NAMING_MARKERS.has(token.normal)
    );
    if (hasName) count += 1;
  }

  return count;
}
