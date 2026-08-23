import type { Percentile } from '@truthlens/shared';

/**
 * Percentiles against a stated baseline.
 *
 * A percentile with no corpus behind it is a number pretending to be a measurement, so the
 * corpus travels with every figure and the interface prints its name and genre next to each
 * one. The corpus is injected rather than imported: `packages/core` does not get to decide
 * what "normal" is, and a language pack ships its own.
 */

export type MeasureName =
  | 'hedgingDensity'
  | 'intensifierDensity'
  | 'namedAttributionRatio'
  | 'sentenceLengthVariance'
  | 'emotionalValenceRange';

export interface ReferenceCorpus {
  readonly id: string;
  readonly version: string;
  readonly genre: 'news' | 'encyclopedic';
  readonly displayName: string;
  readonly documentCount: number;
  /**
   * 101 values per measure: the observed value at each percentile from 0 to 100 inclusive.
   * Storing the curve rather than the corpus keeps the bundle small and the licensing clean —
   * the underlying text is copyleft and is never redistributed (ADR-006).
   */
  readonly quantiles: Readonly<Record<MeasureName, readonly number[]>>;
  readonly units: Readonly<Record<MeasureName, string>>;
}

/**
 * Where `value` falls on the corpus curve, interpolated between the two nearest breakpoints
 * so that two documents differing slightly do not report the same percentile.
 */
export function percentileOf(quantiles: readonly number[], value: number): number {
  if (quantiles.length === 0) return 50;
  const first = quantiles[0]!;
  const last = quantiles[quantiles.length - 1]!;
  if (value <= first) return 0;
  if (value >= last) return 100;

  const step = 100 / (quantiles.length - 1);
  for (let i = 1; i < quantiles.length; i += 1) {
    const upper = quantiles[i]!;
    if (value > upper) continue;
    const lower = quantiles[i - 1]!;
    const within = upper === lower ? 0 : (value - lower) / (upper - lower);
    return Math.round(((i - 1 + within) * step + Number.EPSILON) * 10) / 10;
  }
  return 100;
}

/** The corpus median, which the interface marks on every distribution line. */
export function medianOf(quantiles: readonly number[]): number {
  return quantiles[Math.floor((quantiles.length - 1) / 2)] ?? 0;
}

export function measure(corpus: ReferenceCorpus, name: MeasureName, value: number): Percentile {
  const quantiles = corpus.quantiles[name];
  return {
    value: Math.round(value * 1000) / 1000,
    percentile: percentileOf(quantiles, value),
    unit: corpus.units[name],
    corpusMedian: Math.round(medianOf(quantiles) * 1000) / 1000,
  };
}
