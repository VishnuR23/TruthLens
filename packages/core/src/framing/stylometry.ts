import type { FramingReport } from '@truthlens/shared';

import { countWords, type FramingDocument } from './document.js';
import { measure, percentileOf, type ReferenceCorpus } from './distributions.js';

/**
 * Stylometric description. Off by default, hidden below 300 words, and behind a disclosure.
 *
 * Every measure here is a property of the text. None of them is evidence about who wrote it,
 * and there is no function in this project that turns them into such evidence. Peer-reviewed
 * evaluation of fourteen detection tools found none reaching 80% accuracy, and a Stanford
 * study found seven common detectors misclassified 61% of TOEFL essays by non-native English
 * writers — unanimously on roughly a fifth of them. The mechanism is that low-perplexity,
 * standard-syntax writing scores as machine-like, which is a description of anyone who writes
 * carefully in a second language.
 *
 * We report the measures and refuse the inference. See CONTRIBUTING.md: an authorship
 * classifier is a permanent non-goal, not an unimplemented feature.
 */

/** Below this, the measures are noise and the module renders nothing at all. */
export const MINIMUM_WORDS = 300;

export interface StylometryOptions {
  readonly enabled: boolean;
  /**
   * Measured false-positive rate on the non-native-English evaluation subset, printed in the
   * disclosure. Until Phase 6 produces one there is no honest number, and the disclosure says
   * that rather than showing a reassuring blank.
   */
  readonly measuredFalsePositiveRate: number | null;
}

export function describeStyle(
  doc: FramingDocument,
  corpus: ReferenceCorpus,
  options: StylometryOptions
): NonNullable<FramingReport['stylometry']> {
  const wordCount = doc.wordCount;
  const enabled = options.enabled && wordCount >= MINIMUM_WORDS;

  const disclosure =
    options.measuredFalsePositiveRate === null
      ? 'These are properties of the text, not evidence of authorship. This project has no evaluation figures yet, so no threshold has been validated and nothing here should be read as a signal about who wrote this.'
      : `These are properties of the text, not evidence of authorship. On our own evaluation set these measures flag ${(options.measuredFalsePositiveRate * 100).toFixed(1)}% of texts by non-native English writers as unusual, which is the rate at which they would be wrong about a person.`;

  if (!enabled) {
    return { enabled: false, wordCount, disclosure, measures: {} };
  }

  const lengths = doc.sentences
    .map((sentence) => countWords(doc.text.slice(sentence.start, sentence.end)))
    .filter((length) => length > 0);

  const measures: Record<string, ReturnType<typeof measure>> = {
    sentenceLengthVariance: measure(corpus, 'sentenceLengthVariance', variance(lengths)),
  };

  // Measures with no corpus curve are reported against the sentence-length curve's shape only
  // where that is meaningful; otherwise they carry their raw value and a percentile of 50,
  // which the interface renders as "no baseline" rather than as "average".
  const burstinessValue = burstiness(lengths);
  measures.burstiness = {
    value: Math.round(burstinessValue * 1000) / 1000,
    percentile: percentileOf(corpus.quantiles.sentenceLengthVariance, variance(lengths)),
    unit: 'coefficient of variation of sentence length',
  };

  measures.typeTokenRatio = {
    value: Math.round(typeTokenRatio(doc) * 1000) / 1000,
    percentile: 50,
    unit: 'distinct words per word (no baseline)',
  };

  return { enabled: true, wordCount, disclosure, measures };
}

function variance(values: readonly number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1);
}

/** Coefficient of variation: how uneven the sentence lengths are, independent of their scale. */
function burstiness(values: readonly number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return mean === 0 ? 0 : Math.sqrt(variance(values)) / mean;
}

function typeTokenRatio(doc: FramingDocument): number {
  const words = doc.text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [];
  if (words.length === 0) return 0;
  return new Set(words).size / words.length;
}
