import { franc } from 'franc-min';
import type { Degradation, FramingReport } from '@truthlens/shared';

import {
  countWords,
  lexicalDocument,
  modelDocument,
  type FramingDocument,
  type Tagger,
} from './document.js';
import { measure, type ReferenceCorpus } from './distributions.js';
import { detectAgencyDeletion } from './detectors/agency.js';
import { detectAttribution } from './detectors/attribution.js';
import { detectEmotionalAppeal } from './detectors/emotional.js';
import { detectEntityTreatment } from './detectors/entity-treatment.js';
import { detectHedgingAndBoosting } from './detectors/hedging.js';
import { detectLoadedLanguage } from './detectors/loaded-language.js';
import { detectVagueQuantifiers } from './detectors/quantifiers.js';
import { rawMeasures } from './measures.js';
import { describeStyle, type StylometryOptions } from './stylometry.js';

/**
 * Panel C. Runs entirely on the device: no network, no key, no language model.
 *
 * Two paths. The lexical path needs nothing but this file and its lexicons and is what runs
 * before the tagger is ready. The tagged path adds part-of-speech evidence, which is what
 * makes hedge disambiguation, agency deletion, and entity treatment possible at all. Findings
 * record which path produced them, because the lexical ones are coarser and a reader should
 * know which they are looking at.
 *
 * There is no document score here, and no function in this module returns one.
 */

export interface FramingOptions {
  readonly corpus: ReferenceCorpus;
  readonly stylometry: StylometryOptions;
  /** Omit to run the lexical path. Receives the normalised text, never the raw page. */
  readonly tagger?: (text: string) => Tagger;
}

export interface FramingOutcome {
  readonly report: FramingReport;
  readonly degradations: readonly Degradation[];
}

/** ISO 639-3 as franc reports it, mapped to the BCP 47 tag the schema carries. */
const ENGLISH = 'eng';

/**
 * franc needs a reasonable amount of text to be reliable and reports `und` below it. Short
 * selections are treated as English rather than refused: an eight-word selection on an English
 * page is not evidence of another language, and refusing it would make the panel useless for
 * the commonest case.
 */
const LANGUAGE_DETECTION_MINIMUM_WORDS = 12;

export function detectLanguage(text: string): { detected: string; supported: boolean } {
  if (countWords(text) < LANGUAGE_DETECTION_MINIMUM_WORDS) {
    return { detected: 'en', supported: true };
  }
  const code = franc(text);
  if (code === ENGLISH || code === 'und') return { detected: 'en', supported: true };
  return { detected: code, supported: false };
}

export function analyzeFraming(raw: string, options: FramingOptions): FramingOutcome {
  const language = detectLanguage(raw);
  const degradations: Degradation[] = [];

  if (!language.supported) {
    // Running English cue lists over another language produces findings that look real and are
    // not. Refusing is the only honest option until a language pack exists.
    degradations.push({
      component: 'framing.language-gate',
      detail: language.detected,
      reason: 'unsupported-language',
      userMessage:
        'Framing analysis only works on English. These detectors were not run, because running them on other languages produces findings that look real and are not.',
    });
    return { report: emptyReport(language, options.corpus), degradations };
  }

  const doc: FramingDocument =
    options.tagger === undefined ? lexicalDocument(raw) : modelDocument(raw, options.tagger);

  if (doc.mode === 'lexical') {
    degradations.push({
      component: 'framing.model',
      reason: 'model-unavailable',
      userMessage:
        'Framing ran on the rule-based path. Hedges that depend on grammar, agency deletion, and entity treatment were not checked, so this is an undercount rather than a clean result.',
    });
  }

  const hedging = detectHedgingAndBoosting(doc);
  const loaded = detectLoadedLanguage(doc);
  const attribution = detectAttribution(doc);
  const agency = detectAgencyDeletion(doc);
  const quantifiers = detectVagueQuantifiers(doc);
  const emotional = detectEmotionalAppeal(doc);
  const entities = detectEntityTreatment(doc);

  // Computed by the same function the reference corpus was built with, so the value and the
  // curve it is placed on always describe the same quantity.
  const measured = rawMeasures(doc);

  const report: FramingReport = {
    language,
    findings: [
      ...hedging.findings,
      ...loaded.findings,
      ...attribution.findings,
      ...agency.findings,
      ...quantifiers.findings,
      ...emotional.findings,
      ...entities.findings,
    ],
    distributions: {
      hedgingDensity: measure(options.corpus, 'hedgingDensity', measured.hedgingDensity),
      intensifierDensity: measure(
        options.corpus,
        'intensifierDensity',
        measured.intensifierDensity
      ),
      namedAttributionRatio: measure(
        options.corpus,
        'namedAttributionRatio',
        measured.namedAttributionRatio
      ),
      sentenceLengthVariance: measure(
        options.corpus,
        'sentenceLengthVariance',
        measured.sentenceLengthVariance
      ),
      emotionalValenceRange: measure(
        options.corpus,
        'emotionalValenceRange',
        measured.emotionalValenceRange
      ),
    },
    stylometry: describeStyle(doc, options.corpus, options.stylometry),
    sentimentTrajectory: emotional.trajectory,
    entityTreatment: entities.entities,
    referenceCorpus: {
      id: options.corpus.id,
      version: options.corpus.version,
      genre: options.corpus.genre,
      displayName: options.corpus.displayName,
      documentCount: options.corpus.documentCount,
    },
  };

  return { report, degradations };
}

function emptyReport(
  language: { detected: string; supported: boolean },
  corpus: ReferenceCorpus
): FramingReport {
  const zero = (name: Parameters<typeof measure>[1]) => measure(corpus, name, 0);
  return {
    language,
    findings: [],
    distributions: {
      hedgingDensity: zero('hedgingDensity'),
      intensifierDensity: zero('intensifierDensity'),
      namedAttributionRatio: zero('namedAttributionRatio'),
      sentenceLengthVariance: zero('sentenceLengthVariance'),
      emotionalValenceRange: zero('emotionalValenceRange'),
    },
    sentimentTrajectory: [],
    entityTreatment: [],
    referenceCorpus: {
      id: corpus.id,
      version: corpus.version,
      genre: corpus.genre,
      displayName: corpus.displayName,
      documentCount: corpus.documentCount,
    },
  };
}

export { lexicalDocument, modelDocument, splitSentences, countWords } from './document.js';
export type { FramingDocument, FramingToken, FramingSentence, Tagger } from './document.js';
export { measure, percentileOf, medianOf } from './distributions.js';
export type { ReferenceCorpus, MeasureName } from './distributions.js';
export { rawMeasures, sampleVariance } from './measures.js';
export type { RawMeasures } from './measures.js';
export { MINIMUM_WORDS as STYLOMETRY_MINIMUM_WORDS } from './stylometry.js';
export type { StylometryOptions } from './stylometry.js';
