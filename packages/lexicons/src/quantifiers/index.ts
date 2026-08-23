/**
 * Vague quantifiers: expressions of magnitude that carry no magnitude.
 *
 * "A number of residents objected" reads the same whether three people objected or three
 * thousand did. The point is not that a writer should always have a figure — often nobody
 * has one — but that a reader should be able to see where a figure is absent.
 */

export interface QuantifierCue {
  readonly text: string;
  readonly kind: QuantifierKind;
}

export type QuantifierKind =
  /** An unspecified count or proportion. */
  | 'unspecified-magnitude'
  /** A claimed change without a baseline or a rate. */
  | 'unspecified-trend'
  /** A comparison with no stated comparator. */
  | 'dangling-comparison';

export const VAGUE_QUANTIFIERS: readonly QuantifierCue[] = [
  { text: 'a number of', kind: 'unspecified-magnitude' },
  { text: 'a range of', kind: 'unspecified-magnitude' },
  { text: 'a variety of', kind: 'unspecified-magnitude' },
  { text: 'a handful of', kind: 'unspecified-magnitude' },
  { text: 'a series of', kind: 'unspecified-magnitude' },
  { text: 'a host of', kind: 'unspecified-magnitude' },
  { text: 'a raft of', kind: 'unspecified-magnitude' },
  { text: 'a slew of', kind: 'unspecified-magnitude' },
  { text: 'a wave of', kind: 'unspecified-magnitude' },
  { text: 'a string of', kind: 'unspecified-magnitude' },
  { text: 'countless', kind: 'unspecified-magnitude' },
  { text: 'numerous', kind: 'unspecified-magnitude' },
  { text: 'several', kind: 'unspecified-magnitude' },
  { text: 'various', kind: 'unspecified-magnitude' },
  { text: 'multiple', kind: 'unspecified-magnitude' },
  { text: 'many', kind: 'unspecified-magnitude' },
  { text: 'few', kind: 'unspecified-magnitude' },
  { text: 'most', kind: 'unspecified-magnitude' },
  { text: 'much of', kind: 'unspecified-magnitude' },
  { text: 'the vast majority', kind: 'unspecified-magnitude' },
  { text: 'the overwhelming majority', kind: 'unspecified-magnitude' },
  { text: 'a significant number', kind: 'unspecified-magnitude' },
  { text: 'a substantial number', kind: 'unspecified-magnitude' },
  { text: 'a large proportion', kind: 'unspecified-magnitude' },
  { text: 'a small proportion', kind: 'unspecified-magnitude' },
  { text: 'up to', kind: 'unspecified-magnitude' },
  { text: 'as many as', kind: 'unspecified-magnitude' },
  { text: 'as much as', kind: 'unspecified-magnitude' },

  { text: 'a growing number', kind: 'unspecified-trend' },
  { text: 'a rising number', kind: 'unspecified-trend' },
  { text: 'an increasing number', kind: 'unspecified-trend' },
  { text: 'a declining number', kind: 'unspecified-trend' },
  { text: 'more and more', kind: 'unspecified-trend' },
  { text: 'fewer and fewer', kind: 'unspecified-trend' },
  { text: 'on the rise', kind: 'unspecified-trend' },
  { text: 'on the decline', kind: 'unspecified-trend' },
  { text: 'surging', kind: 'unspecified-trend' },
  { text: 'plummeting', kind: 'unspecified-trend' },
  { text: 'soaring', kind: 'unspecified-trend' },
  { text: 'spiralling', kind: 'unspecified-trend' },
  { text: 'skyrocketing', kind: 'unspecified-trend' },

  { text: 'far more', kind: 'dangling-comparison' },
  { text: 'far fewer', kind: 'dangling-comparison' },
  { text: 'far less', kind: 'dangling-comparison' },
  { text: 'much higher', kind: 'dangling-comparison' },
  { text: 'much lower', kind: 'dangling-comparison' },
  { text: 'significantly higher', kind: 'dangling-comparison' },
  { text: 'significantly lower', kind: 'dangling-comparison' },
  { text: 'twice as', kind: 'dangling-comparison' },
  { text: 'half as', kind: 'dangling-comparison' },
];

export const QUANTIFIER_EXPLANATION: Record<QuantifierKind, string> = {
  'unspecified-magnitude':
    'This states a quantity without giving one. The sentence would read the same at any scale.',
  'unspecified-trend':
    'This asserts a change without a baseline, a rate, or a period to measure it over.',
  'dangling-comparison': 'This compares without saying what the comparison is against.',
};
