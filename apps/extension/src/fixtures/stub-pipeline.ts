import {
  analysisSchema,
  sampleAnalysis,
  type Analysis,
  type Target,
} from '@veritas-lens/shared';
import { uuidv7 } from '@veritas-lens/core';

/**
 * The Phase 1 stand-in for the analysis pipeline.
 *
 * This is the only place in the extension that produces a result it did not compute, and it
 * is named for what it is. The target is real — captured from the page, normalised, hashed,
 * and anchored by packages/core — and the three panels are the fixture in
 * packages/shared/src/fixtures. Phases 2 to 4 replace the panels one at a time; this module
 * is deleted when the last one lands.
 *
 * The panel renders a banner over every result that comes from here. A demo that looks like a
 * finished analysis is how a tool like this teaches people to trust it before it has earned it.
 */
export function stubAnalysisFor(target: Target): Analysis {
  const analysis: Analysis = {
    ...sampleAnalysis,
    id: uuidv7(),
    createdAt: new Date().toISOString(),
    target,
  };
  // Parsed rather than asserted: if the captured target does not satisfy the schema, that is a
  // bug in capture, and it should surface here rather than as a strange panel three steps later.
  return analysisSchema.parse(analysis) as Analysis;
}
