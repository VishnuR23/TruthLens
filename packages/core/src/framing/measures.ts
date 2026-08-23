import type { FramingDocument } from './document.js';
import { countWords } from './document.js';
import { detectAttribution } from './detectors/attribution.js';
import { detectEmotionalAppeal } from './detectors/emotional.js';
import { detectHedgingAndBoosting } from './detectors/hedging.js';
import { perThousandWords } from './match.js';

/**
 * The raw quantities the five reported distributions are computed from.
 *
 * Extracted so that the reference corpus and the panel measure the same thing with the same
 * code. A corpus built by a second implementation of "hedging density" would produce a
 * baseline that quietly does not describe what the panel measures, and every percentile drawn
 * against it would be wrong in a way nobody could see.
 */
export interface RawMeasures {
  readonly hedgingDensity: number;
  readonly intensifierDensity: number;
  readonly namedAttributionRatio: number;
  readonly sentenceLengthVariance: number;
  readonly emotionalValenceRange: number;
}

export function rawMeasures(doc: FramingDocument): RawMeasures {
  const hedging = detectHedgingAndBoosting(doc);
  const attribution = detectAttribution(doc);
  const emotional = detectEmotionalAppeal(doc);

  const attributions = attribution.named + attribution.unnamed;
  const lengths = doc.sentences
    .map((sentence) => countWords(doc.text.slice(sentence.start, sentence.end)))
    .filter((length) => length > 0);

  return {
    hedgingDensity: perThousandWords(hedging.hedgeCount, doc.wordCount),
    intensifierDensity: perThousandWords(emotional.intensifierCount, doc.wordCount),
    namedAttributionRatio: attributions === 0 ? 0 : attribution.named / attributions,
    sentenceLengthVariance: sampleVariance(lengths),
    emotionalValenceRange: emotional.valenceRange,
  };
}

export function sampleVariance(values: readonly number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1);
}
