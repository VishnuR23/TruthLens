// @ts-expect-error — vader-sentiment (Apache-2.0) ships no type declarations. The one call
// used here is the one in its README, and the tests in this package exercise it.
import vaderModule from 'vader-sentiment';

/**
 * VADER, behind one typed function.
 *
 * The library is untyped JavaScript, and letting an `any` from a dependency spread through the
 * detectors is how a rename in a minor release becomes a silent `undefined` in a panel. The
 * suppression stays on this line and nowhere else.
 *
 * Returns the compound score: −1 to +1, negative to positive. It is a lexicon lookup with a
 * few heuristics, not an opinion about the subject matter, and the panel never renders it as a
 * verdict about anyone.
 */
export interface PolarityScores {
  /** Normalised sum of the lexicon scores, −1 to +1. */
  readonly compound: number;
  /** Share of the text carrying positive affect. */
  readonly pos: number;
  /** Share carrying negative affect. */
  readonly neg: number;
  /** Share carrying none. */
  readonly neu: number;
}

interface VaderAnalyzer {
  readonly SentimentIntensityAnalyzer: {
    polarity_scores(text: string): PolarityScores;
  };
}

const vader = vaderModule as VaderAnalyzer;

export function polarityScores(text: string): PolarityScores {
  return vader.SentimentIntensityAnalyzer.polarity_scores(text);
}

export function compoundValence(text: string): number {
  return polarityScores(text).compound;
}
