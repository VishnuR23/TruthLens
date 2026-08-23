/**
 * Epistemic hedges: expressions that withhold full commitment to a proposition.
 *
 * Organised by Hyland's metadiscourse categories so that a finding can say which kind of
 * hedge it found rather than only that it found one. See PROVENANCE.md for how this list was
 * assembled and why it is not a copy of anyone's file.
 *
 * Several of these are ambiguous and the cue alone is not enough. "May" is a hedge in "the
 * dredging may remove sediment" and a permission in "residents may apply until Friday"; the
 * detector disambiguates with part-of-speech and the surrounding clause, and the members
 * flagged `needsDisambiguation` are the ones where it must.
 */

export interface Cue {
  /** Matched against lowercased lemmas, or against the surface form for multi-word cues. */
  readonly text: string;
  readonly category: HedgeCategory;
  /**
   * True where the cue has a common non-epistemic reading. The detector must check
   * part-of-speech and clause context before reporting these, and reports the rest directly.
   */
  readonly needsDisambiguation?: boolean;
}

export type HedgeCategory =
  /** Modal verbs marking possibility rather than fact. */
  | 'modal'
  /** Verbs that frame a proposition as inference rather than observation. */
  | 'epistemic-verb'
  /** Adverbs weakening the strength of a claim. */
  | 'adverb'
  /** Adjectives marking uncertainty. */
  | 'adjective'
  /** Expressions making a quantity or boundary approximate. */
  | 'approximator'
  /** Phrases attributing the claim to the writer's own perspective. */
  | 'self-attribution';

export const HEDGES: readonly Cue[] = [
  // Modals. Every one of these has a deontic (permission or obligation) reading as well as
  // an epistemic one, which is exactly why regex-only hedge detection produces noise.
  { text: 'may', category: 'modal', needsDisambiguation: true },
  { text: 'might', category: 'modal', needsDisambiguation: true },
  { text: 'could', category: 'modal', needsDisambiguation: true },
  { text: 'would', category: 'modal', needsDisambiguation: true },
  { text: 'should', category: 'modal', needsDisambiguation: true },
  { text: 'ought', category: 'modal', needsDisambiguation: true },

  // Epistemic verbs.
  { text: 'suggest', category: 'epistemic-verb' },
  { text: 'indicate', category: 'epistemic-verb' },
  { text: 'appear', category: 'epistemic-verb', needsDisambiguation: true },
  { text: 'seem', category: 'epistemic-verb' },
  { text: 'assume', category: 'epistemic-verb' },
  { text: 'presume', category: 'epistemic-verb' },
  { text: 'suppose', category: 'epistemic-verb' },
  { text: 'postulate', category: 'epistemic-verb' },
  { text: 'speculate', category: 'epistemic-verb' },
  { text: 'estimate', category: 'epistemic-verb', needsDisambiguation: true },
  { text: 'imply', category: 'epistemic-verb' },
  { text: 'suspect', category: 'epistemic-verb', needsDisambiguation: true },
  { text: 'believe', category: 'epistemic-verb' },
  { text: 'doubt', category: 'epistemic-verb' },
  { text: 'claim', category: 'epistemic-verb', needsDisambiguation: true },
  { text: 'argue', category: 'epistemic-verb', needsDisambiguation: true },
  { text: 'tend', category: 'epistemic-verb', needsDisambiguation: true },

  // Adverbs.
  { text: 'perhaps', category: 'adverb' },
  { text: 'possibly', category: 'adverb' },
  { text: 'probably', category: 'adverb' },
  { text: 'presumably', category: 'adverb' },
  { text: 'apparently', category: 'adverb' },
  { text: 'arguably', category: 'adverb' },
  { text: 'seemingly', category: 'adverb' },
  { text: 'reportedly', category: 'adverb' },
  { text: 'allegedly', category: 'adverb' },
  { text: 'supposedly', category: 'adverb' },
  { text: 'conceivably', category: 'adverb' },
  { text: 'plausibly', category: 'adverb' },
  { text: 'maybe', category: 'adverb' },
  { text: 'somewhat', category: 'adverb' },
  { text: 'relatively', category: 'adverb', needsDisambiguation: true },
  { text: 'largely', category: 'adverb' },
  { text: 'generally', category: 'adverb' },
  { text: 'typically', category: 'adverb' },
  { text: 'usually', category: 'adverb' },
  { text: 'often', category: 'adverb' },
  { text: 'sometimes', category: 'adverb' },
  { text: 'frequently', category: 'adverb' },
  { text: 'mostly', category: 'adverb' },
  { text: 'mainly', category: 'adverb' },
  { text: 'broadly', category: 'adverb' },
  { text: 'essentially', category: 'adverb' },
  { text: 'virtually', category: 'adverb' },
  { text: 'fairly', category: 'adverb', needsDisambiguation: true },
  { text: 'rather', category: 'adverb', needsDisambiguation: true },
  { text: 'quite', category: 'adverb', needsDisambiguation: true },

  // Adjectives.
  { text: 'possible', category: 'adjective' },
  { text: 'probable', category: 'adjective' },
  { text: 'likely', category: 'adjective' },
  { text: 'unlikely', category: 'adjective' },
  { text: 'uncertain', category: 'adjective' },
  { text: 'unclear', category: 'adjective' },
  { text: 'doubtful', category: 'adjective' },
  { text: 'plausible', category: 'adjective' },
  { text: 'apparent', category: 'adjective' },
  { text: 'potential', category: 'adjective' },

  // Approximators.
  { text: 'about', category: 'approximator', needsDisambiguation: true },
  { text: 'around', category: 'approximator', needsDisambiguation: true },
  { text: 'approximately', category: 'approximator' },
  { text: 'roughly', category: 'approximator' },
  { text: 'nearly', category: 'approximator' },
  { text: 'almost', category: 'approximator' },
  { text: 'some', category: 'approximator', needsDisambiguation: true },
];

/** Multi-word hedges, matched against the surface text rather than token lemmas. */
export const HEDGE_PHRASES: readonly Cue[] = [
  { text: 'in my opinion', category: 'self-attribution' },
  { text: 'in our opinion', category: 'self-attribution' },
  { text: 'in my view', category: 'self-attribution' },
  { text: 'in our view', category: 'self-attribution' },
  { text: 'from this perspective', category: 'self-attribution' },
  { text: 'to our knowledge', category: 'self-attribution' },
  { text: 'as far as we know', category: 'self-attribution' },
  { text: 'it is understood', category: 'epistemic-verb' },
  { text: 'it is believed', category: 'epistemic-verb' },
  { text: 'it is thought', category: 'epistemic-verb' },
  { text: 'it appears that', category: 'epistemic-verb' },
  { text: 'it seems that', category: 'epistemic-verb' },
  { text: 'in most cases', category: 'approximator' },
  { text: 'on the whole', category: 'approximator' },
  { text: 'more or less', category: 'approximator' },
  { text: 'to some extent', category: 'approximator' },
  { text: 'a certain extent', category: 'approximator' },
  { text: 'tends to', category: 'epistemic-verb' },
  { text: 'tend to', category: 'epistemic-verb' },
];

/**
 * Words that, immediately after an ambiguous modal, mark the deontic reading — permission or
 * obligation rather than possibility. "Residents may apply" is not a hedge.
 */
export const DEONTIC_FOLLOWERS: ReadonlySet<string> = new Set([
  'apply',
  'appeal',
  'request',
  'submit',
  'register',
  'attend',
  'enter',
  'vote',
  'claim',
  'contact',
  'access',
  'use',
  'obtain',
  'receive',
  'wish',
  'choose',
  'opt',
]);
