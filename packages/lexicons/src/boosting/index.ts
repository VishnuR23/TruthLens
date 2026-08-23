/**
 * Boosters: expressions that assert full commitment to a proposition, closing down the space
 * for alternatives. The mirror of the hedges in `../hedging`, from the same taxonomy.
 *
 * Neither high nor low booster density is a fault. Reporting a fact plainly uses no boosters;
 * so does careful hedged writing. What the panel shows is where the text is doing this, not
 * whether it should be.
 */

export interface BoosterCue {
  readonly text: string;
  readonly category: BoosterCategory;
  readonly needsDisambiguation?: boolean;
}

export type BoosterCategory =
  /** Modals asserting necessity. */
  | 'modal'
  /** Verbs presenting a proposition as established. */
  | 'factive-verb'
  /** Adverbs amplifying certainty. */
  | 'adverb'
  /** Adjectives asserting the claim is beyond question. */
  | 'adjective';

export const BOOSTERS: readonly BoosterCue[] = [
  { text: 'must', category: 'modal', needsDisambiguation: true },
  { text: 'will', category: 'modal', needsDisambiguation: true },
  { text: 'cannot', category: 'modal' },

  { text: 'demonstrate', category: 'factive-verb' },
  { text: 'prove', category: 'factive-verb' },
  { text: 'establish', category: 'factive-verb', needsDisambiguation: true },
  { text: 'show', category: 'factive-verb', needsDisambiguation: true },
  { text: 'confirm', category: 'factive-verb' },
  { text: 'reveal', category: 'factive-verb' },
  { text: 'expose', category: 'factive-verb' },
  { text: 'know', category: 'factive-verb', needsDisambiguation: true },
  { text: 'realise', category: 'factive-verb' },
  { text: 'realize', category: 'factive-verb' },

  { text: 'clearly', category: 'adverb' },
  { text: 'obviously', category: 'adverb' },
  { text: 'evidently', category: 'adverb' },
  { text: 'certainly', category: 'adverb' },
  { text: 'definitely', category: 'adverb' },
  { text: 'undoubtedly', category: 'adverb' },
  { text: 'indisputably', category: 'adverb' },
  { text: 'undeniably', category: 'adverb' },
  { text: 'conclusively', category: 'adverb' },
  { text: 'decidedly', category: 'adverb' },
  { text: 'unquestionably', category: 'adverb' },
  { text: 'necessarily', category: 'adverb' },
  { text: 'always', category: 'adverb', needsDisambiguation: true },
  { text: 'never', category: 'adverb', needsDisambiguation: true },
  { text: 'truly', category: 'adverb' },
  { text: 'indeed', category: 'adverb' },
  { text: 'actually', category: 'adverb', needsDisambiguation: true },

  { text: 'clear', category: 'adjective', needsDisambiguation: true },
  { text: 'obvious', category: 'adjective' },
  { text: 'evident', category: 'adjective' },
  { text: 'certain', category: 'adjective', needsDisambiguation: true },
  { text: 'undeniable', category: 'adjective' },
  { text: 'indisputable', category: 'adjective' },
  { text: 'definite', category: 'adjective' },
  { text: 'unmistakable', category: 'adjective' },
];

export const BOOSTER_PHRASES: readonly BoosterCue[] = [
  { text: 'of course', category: 'adverb' },
  { text: 'in fact', category: 'adverb' },
  { text: 'no doubt', category: 'adverb' },
  { text: 'without doubt', category: 'adverb' },
  { text: 'beyond doubt', category: 'adverb' },
  { text: 'beyond question', category: 'adverb' },
  { text: 'it is clear that', category: 'adjective' },
  { text: 'there is no question', category: 'adjective' },
  { text: 'the fact is', category: 'factive-verb' },
  { text: 'the truth is', category: 'factive-verb' },
  { text: 'everyone knows', category: 'factive-verb' },
];
