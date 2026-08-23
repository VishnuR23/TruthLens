import { analyzeFraming, createWinkTagger, uuidv7, type Tagger } from '@truthlens/core';
import { NEWS_CORPUS } from '@truthlens/corpus';
import { analysisSchema, sampleAnalysis, type Analysis, type Target } from '@truthlens/shared';

/**
 * The pipeline as far as it is built.
 *
 * Panel C (framing) is real: it runs on the device, over the text the user selected, with no
 * network call and no key. Panels A and B are still the sample in packages/shared/src/fixtures,
 * and the panel says so above them. They are replaced in Phases 3 and 4, and the wording in
 * the side panel is what has to change with them.
 *
 * Stylometry is off. It is opt-in per ADR-011 and there is no measured false-positive rate for
 * it yet, so shipping it switched on would be shipping a number nobody has checked.
 */

const STYLOMETRY_OFF = { enabled: false, measuredFalsePositiveRate: null } as const;

/**
 * The tagger, or nothing.
 *
 * If the part-of-speech model fails to load, framing runs on the lexical path instead of
 * failing: the result is coarser, every finding records that it came from the lexical path,
 * and `analyzeFraming` adds a degradation the panel shows. A partial answer that says which
 * part is missing beats no answer.
 */
function tagger(): ((text: string) => Tagger) | undefined {
  try {
    // Touch the model once here so a load failure surfaces as a degradation rather than as an
    // exception thrown from the middle of the analysis.
    createWinkTagger('probe');
    return createWinkTagger;
  } catch (error: unknown) {
    console.warn('TruthLens: part-of-speech model unavailable, using the lexical path', error);
    return undefined;
  }
}

export function analyzeSelection(target: Target, text: string): Analysis {
  const tag = tagger();
  const framing = analyzeFraming(text, {
    corpus: NEWS_CORPUS,
    stylometry: STYLOMETRY_OFF,
    ...(tag === undefined ? {} : { tagger: tag }),
  });

  const analysis: Analysis = {
    ...sampleAnalysis,
    id: uuidv7(),
    createdAt: new Date().toISOString(),
    target,
    framing: framing.report,
    degradations: [...framing.degradations],
  };

  // Parsed rather than asserted: if what the detectors produced does not satisfy the schema,
  // that is a bug here, and it should surface at the boundary rather than as a strange panel
  // three steps later.
  return analysisSchema.parse(analysis);
}
