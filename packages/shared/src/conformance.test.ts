import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { describe, expect, it } from 'vitest';

import { analysisSchema, type Analysis } from './generated/analysis.zod.js';
import jsonSchema from '../schema/analysis.schema.json';
import { sampleAnalysis } from './fixtures/sample-analysis.js';

/**
 * Two validators, one contract.
 *
 * Comparing file contents catches someone hand-editing the generated Zod. It does not catch
 * the generator silently dropping a constraint — a `.strict()` that went missing, a pattern
 * that did not survive. So every case below is checked against both Ajv (reading the JSON
 * Schema directly, and therefore the authority) and the generated Zod, and the two must
 * agree. Disagreement means the generator lost something.
 */
const ajv = addFormats(new Ajv2020({ allErrors: true, strict: false }));
const validateWithAjv = ajv.compile(jsonSchema);

function agree(value: unknown): { ajv: boolean; zod: boolean } {
  return { ajv: validateWithAjv(value), zod: analysisSchema.safeParse(value).success };
}

/** Structured-clone the fixture so a mutation in one case cannot leak into the next. */
const mutate = (change: (draft: Analysis) => void): unknown => {
  const draft = structuredClone(sampleAnalysis);
  change(draft);
  return draft;
};

describe('the sample analysis', () => {
  it('is accepted by both validators', () => {
    const result = agree(sampleAnalysis);
    expect(result).toEqual({ ajv: true, zod: true });
  });
});

describe('constraints that must survive generation', () => {
  const cases: Array<[string, unknown]> = [
    [
      'a missing degradations array',
      mutate((d) => delete (d as Partial<Analysis>).degradations),
    ],
    ['an unknown top-level property', mutate((d) => Object.assign(d, { truthScore: 0.8 }))],
    [
      'an id that is not a UUIDv7',
      mutate((d) => (d.id = '00000000-0000-4000-8000-000000000000')),
    ],
    ['a non-ISO createdAt', mutate((d) => (d.createdAt = 'last Tuesday'))],
    ['a non-semver engineVersion', mutate((d) => (d.engineVersion = 'v1'))],
    ['an unknown target kind', mutate((d) => ((d.target as { kind: string }).kind = 'video'))],
    [
      'a non-http source url',
      mutate((d) => (d.evidence.claims[0]!.sources[0]!.url = 'ftp://x.example/a')),
    ],
    [
      'an invented claim state',
      mutate((d) => ((d.evidence.claims[0] as { state: string }).state = 'true')),
    ],
    [
      'an invented stance',
      mutate(
        (d) => ((d.evidence.claims[0]!.sources[0] as { stance: string }).stance = 'probably')
      ),
    ],
    ['a checkworthiness above 1', mutate((d) => (d.evidence.claims[0]!.checkworthiness = 1.5))],
    [
      'an anchor with no quote selector',
      mutate(
        (d) => delete (d.framing.findings[0]!.anchors[0] as Partial<{ quote: unknown }>).quote
      ),
    ],
    [
      'an unrecognised degradation reason',
      mutate((d) => ((d.degradations[0] as { reason: string }).reason = 'because')),
    ],
    [
      'a third reference-corpus genre',
      mutate((d) => ((d.framing.referenceCorpus as { genre: string }).genre = 'opinion')),
    ],
  ];

  it.each(cases)('both validators reject %s', (_label, value) => {
    expect(agree(value)).toEqual({ ajv: false, zod: false });
  });
});

describe('the no-fabrication guarantee is expressible in the type', () => {
  it('rejects a source whose quote was not verified', () => {
    const value = mutate((d) => {
      (d.evidence.claims[0]!.sources[0] as { quoteVerified: boolean }).quoteVerified = false;
    });
    expect(agree(value)).toEqual({ ajv: false, zod: false });
  });
});

describe('states the schema must permit, because they are the common ones', () => {
  const cases: Array<[string, unknown]> = [
    ['no claims at all', mutate((d) => (d.evidence.claims = []))],
    [
      'a claim with no sources',
      mutate((d) => {
        d.evidence.claims = [d.evidence.claims[1]!];
      }),
    ],
    ['no framing findings', mutate((d) => (d.framing.findings = []))],
    [
      'provenance with nothing but the disclaimers',
      mutate((d) => {
        d.provenance = {
          reverseSearchLinks: [],
          absenceDisclaimer: d.provenance.absenceDisclaimer,
        };
      }),
    ],
  ];

  it.each(cases)('both validators accept %s', (_label, value) => {
    expect(agree(value)).toEqual({ ajv: true, zod: true });
  });
});
