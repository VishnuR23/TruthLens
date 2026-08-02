/**
 * The result contract. Everything here is generated from schema/analysis.schema.json,
 * which is the source of truth; see packages/shared/scripts/generate.mjs.
 *
 * Ajv is deliberately not re-exported. It is a devDependency used by the conformance test
 * to prove the generated Zod faithfully reflects the JSON Schema, and keeping it out of the
 * runtime exports keeps it out of the extension bundle.
 */
export * from './generated/analysis.zod.js';
export { default as analysisJsonSchema } from '../schema/analysis.schema.json';
export { sampleAnalysis } from './fixtures/sample-analysis.js';
