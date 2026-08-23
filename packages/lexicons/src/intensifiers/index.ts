/**
 * Intensifiers: degree adverbs that scale the force of what they modify without adding
 * information about it.
 *
 * Separated from boosters because they do different work. A booster asserts certainty about a
 * proposition ("undoubtedly"); an intensifier raises the volume of a description ("utterly
 * devastating"). Conflating them would make two of the five reported percentiles measure the
 * same thing twice.
 */

export const INTENSIFIERS: readonly string[] = [
  'very',
  'extremely',
  'incredibly',
  'utterly',
  'absolutely',
  'completely',
  'totally',
  'entirely',
  'thoroughly',
  'deeply',
  'highly',
  'hugely',
  'immensely',
  'enormously',
  'vastly',
  'massively',
  'wildly',
  'remarkably',
  'extraordinarily',
  'exceptionally',
  'profoundly',
  'severely',
  'drastically',
  'dramatically',
  'radically',
  'fundamentally',
  'overwhelmingly',
  'unbelievably',
  'astonishingly',
  'strikingly',
  'terribly',
  'awfully',
  'desperately',
  'bitterly',
  'fiercely',
  'furiously',
  'violently',
  'starkly',
  'sharply',
  'acutely',
];

/** Downtoners: the same construction pointed the other way, counted in the same measure. */
export const DOWNTONERS: readonly string[] = [
  'slightly',
  'marginally',
  'mildly',
  'moderately',
  'partially',
  'somewhat',
  'faintly',
  'barely',
  'hardly',
  'scarcely',
];
