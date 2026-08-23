/**
 * Cues for a subset of the SemEval-2020 Task 11 propaganda-technique taxonomy.
 *
 * The taxonomy's own names are used verbatim. They are defined, published, and defensible,
 * which matters more here than usual: the alternative is inventing our own vocabulary of
 * accusation, and a label we made up is a label nobody can argue with on the merits.
 *
 * Two things this is not. It is not a propaganda classifier — a cue match is evidence that a
 * technique's characteristic wording is present, not that the writer is running a propaganda
 * operation, and the panel says so. And it is not exhaustive: the taxonomy has fourteen
 * techniques, several of which (bandwagon, red herring, whataboutism) need discourse-level
 * reasoning that a cue list cannot do. Those are absent rather than approximated.
 */

export interface TechniqueCue {
  readonly text: string;
  readonly technique: Technique;
  /** Cue occurs in ordinary non-loaded use often enough to need clause evidence. */
  readonly needsDisambiguation?: boolean;
}

/** Names as published in the SemEval-2020 Task 11 taxonomy. */
export type Technique =
  | 'loaded language'
  | 'name calling or labelling'
  | 'exaggeration or minimisation'
  | 'appeal to fear or prejudice'
  | 'doubt'
  | 'flag-waving'
  | 'causal oversimplification'
  | 'thought-terminating cliche';

export const TECHNIQUE_CUES: readonly TechniqueCue[] = [
  // Loaded language: words carrying strong affect in place of description.
  { text: 'devastating', technique: 'loaded language' },
  { text: 'catastrophic', technique: 'loaded language' },
  { text: 'disastrous', technique: 'loaded language' },
  { text: 'horrific', technique: 'loaded language' },
  { text: 'appalling', technique: 'loaded language' },
  { text: 'outrageous', technique: 'loaded language' },
  { text: 'shocking', technique: 'loaded language' },
  { text: 'scandalous', technique: 'loaded language' },
  { text: 'disgraceful', technique: 'loaded language' },
  { text: 'shameful', technique: 'loaded language' },
  { text: 'brutal', technique: 'loaded language' },
  { text: 'ruthless', technique: 'loaded language' },
  { text: 'reckless', technique: 'loaded language' },
  { text: 'draconian', technique: 'loaded language' },
  { text: 'sinister', technique: 'loaded language' },
  { text: 'toxic', technique: 'loaded language', needsDisambiguation: true },
  { text: 'chaos', technique: 'loaded language' },
  { text: 'carnage', technique: 'loaded language' },
  { text: 'meltdown', technique: 'loaded language' },
  { text: 'debacle', technique: 'loaded language' },
  { text: 'fiasco', technique: 'loaded language' },
  { text: 'travesty', technique: 'loaded language' },
  { text: 'betrayal', technique: 'loaded language' },
  { text: 'assault', technique: 'loaded language', needsDisambiguation: true },
  { text: 'onslaught', technique: 'loaded language' },
  { text: 'stunning', technique: 'loaded language', needsDisambiguation: true },
  { text: 'staggering', technique: 'loaded language' },

  // Name calling or labelling: an epithet substituted for a description.
  { text: 'radical', technique: 'name calling or labelling', needsDisambiguation: true },
  { text: 'extremist', technique: 'name calling or labelling' },
  { text: 'fanatic', technique: 'name calling or labelling' },
  { text: 'zealot', technique: 'name calling or labelling' },
  { text: 'apologist', technique: 'name calling or labelling' },
  { text: 'shill', technique: 'name calling or labelling' },
  { text: 'stooge', technique: 'name calling or labelling' },
  { text: 'crony', technique: 'name calling or labelling' },
  { text: 'demagogue', technique: 'name calling or labelling' },
  { text: 'mouthpiece', technique: 'name calling or labelling' },
  { text: 'so-called', technique: 'name calling or labelling' },
  { text: 'self-styled', technique: 'name calling or labelling' },
  { text: 'embattled', technique: 'name calling or labelling' },
  { text: 'disgraced', technique: 'name calling or labelling' },
  { text: 'discredited', technique: 'name calling or labelling' },

  // Exaggeration or minimisation.
  { text: 'unprecedented', technique: 'exaggeration or minimisation' },
  { text: 'historic', technique: 'exaggeration or minimisation', needsDisambiguation: true },
  { text: 'astronomical', technique: 'exaggeration or minimisation' },
  { text: 'monumental', technique: 'exaggeration or minimisation' },
  { text: 'colossal', technique: 'exaggeration or minimisation' },
  { text: 'endless', technique: 'exaggeration or minimisation' },
  { text: 'countless', technique: 'exaggeration or minimisation' },
  { text: 'nothing more than', technique: 'exaggeration or minimisation' },
  { text: 'merely', technique: 'exaggeration or minimisation' },
  { text: 'a mere', technique: 'exaggeration or minimisation' },
  { text: 'little more than', technique: 'exaggeration or minimisation' },

  // Appeal to fear or prejudice.
  { text: 'threat', technique: 'appeal to fear or prejudice', needsDisambiguation: true },
  { text: 'menace', technique: 'appeal to fear or prejudice' },
  { text: 'peril', technique: 'appeal to fear or prejudice' },
  { text: 'dangerous', technique: 'appeal to fear or prejudice', needsDisambiguation: true },
  { text: 'alarming', technique: 'appeal to fear or prejudice' },
  { text: 'terrifying', technique: 'appeal to fear or prejudice' },
  { text: 'flood of', technique: 'appeal to fear or prejudice' },
  { text: 'wave of', technique: 'appeal to fear or prejudice' },
  { text: 'invasion of', technique: 'appeal to fear or prejudice' },
  { text: 'under siege', technique: 'appeal to fear or prejudice' },
  { text: 'at risk of', technique: 'appeal to fear or prejudice', needsDisambiguation: true },

  // Doubt: questioning credibility rather than the claim.
  { text: 'supposed', technique: 'doubt', needsDisambiguation: true },
  { text: 'purported', technique: 'doubt' },
  { text: 'alleged', technique: 'doubt' },
  { text: 'questionable', technique: 'doubt' },
  { text: 'dubious', technique: 'doubt' },
  { text: 'suspicious', technique: 'doubt' },
  { text: 'convenient', technique: 'doubt', needsDisambiguation: true },

  // Flag-waving.
  { text: 'un-american', technique: 'flag-waving' },
  { text: 'unpatriotic', technique: 'flag-waving' },
  { text: 'our way of life', technique: 'flag-waving' },
  { text: 'our values', technique: 'flag-waving' },
  { text: 'ordinary people', technique: 'flag-waving' },
  { text: 'hardworking families', technique: 'flag-waving' },
  { text: 'real people', technique: 'flag-waving' },
  { text: 'the elite', technique: 'flag-waving' },

  // Causal oversimplification: single-cause framing of a complex outcome.
  { text: 'because of one', technique: 'causal oversimplification' },
  { text: 'the sole reason', technique: 'causal oversimplification' },
  { text: 'the only reason', technique: 'causal oversimplification' },
  { text: 'entirely to blame', technique: 'causal oversimplification' },
  { text: 'solely responsible', technique: 'causal oversimplification' },
  { text: 'boils down to', technique: 'causal oversimplification' },
  { text: 'comes down to one', technique: 'causal oversimplification' },

  // Thought-terminating cliche: a phrase that closes discussion.
  { text: 'it is what it is', technique: 'thought-terminating cliche' },
  { text: 'end of story', technique: 'thought-terminating cliche' },
  { text: 'case closed', technique: 'thought-terminating cliche' },
  { text: 'nothing to see here', technique: 'thought-terminating cliche' },
  { text: 'that is just how it is', technique: 'thought-terminating cliche' },
  { text: 'you cannot argue with', technique: 'thought-terminating cliche' },
  { text: 'the science is settled', technique: 'thought-terminating cliche' },
  { text: 'everyone knows that', technique: 'thought-terminating cliche' },
  { text: 'at the end of the day', technique: 'thought-terminating cliche' },
];

/** Plain-English descriptions, shown with the finding. Neutral about whether it is warranted. */
export const TECHNIQUE_EXPLANATION: Record<Technique, string> = {
  'loaded language':
    'A word chosen for its emotional charge where a plainer one would carry the same information.',
  'name calling or labelling':
    'A label attached to a person or group in place of a description of what they did.',
  'exaggeration or minimisation':
    'The scale of something is stated in absolute or extreme terms rather than measured ones.',
  'appeal to fear or prejudice':
    'The sentence frames the subject as a danger, which invites a reaction before an assessment.',
  doubt: 'Credibility is questioned without the claim itself being addressed.',
  'flag-waving': 'An appeal to group identity is used in place of an argument.',
  'causal oversimplification':
    'A single cause is given for an outcome that usually has several.',
  'thought-terminating cliche':
    'A stock phrase that signals the question is closed rather than answering it.',
};
