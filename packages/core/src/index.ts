export { buildAnchor, CONTEXT_CHARS } from './text/anchor.js';
export {
  hashNormalized,
  normalizeText,
  toNormalizedRange,
  toRawRange,
} from './text/normalize.js';
export type { NormalizedText } from './text/normalize.js';
export { uuidv7 } from './id/uuidv7.js';

export {
  analyzeFraming,
  detectLanguage,
  lexicalDocument,
  modelDocument,
  splitSentences,
  countWords,
  measure,
  percentileOf,
  medianOf,
  rawMeasures,
  sampleVariance,
  STYLOMETRY_MINIMUM_WORDS,
} from './framing/index.js';
export { createWinkTagger, WINK_MODEL_ID } from './framing/wink.js';
export type {
  FramingOptions,
  FramingOutcome,
  FramingDocument,
  FramingToken,
  FramingSentence,
  Tagger,
  ReferenceCorpus,
  MeasureName,
  RawMeasures,
  StylometryOptions,
} from './framing/index.js';
