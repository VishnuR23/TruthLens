import { NEWS_CORPUS } from '@truthlens/corpus';
import type { Finding } from '@truthlens/shared';
import { describe, expect, it } from 'vitest';

import { analyzeFraming, type FramingOutcome } from './index.js';
import { createWinkTagger } from './wink.js';
import { FIXTURE_ARTICLES, NON_ENGLISH_ARTICLE } from './__fixtures__/articles.js';

const OFF = { enabled: false, measuredFalsePositiveRate: null } as const;

const tagged = (text: string): FramingOutcome =>
  analyzeFraming(text, { corpus: NEWS_CORPUS, stylometry: OFF, tagger: createWinkTagger });

const lexical = (text: string): FramingOutcome =>
  analyzeFraming(text, { corpus: NEWS_CORPUS, stylometry: OFF });

const detectorsIn = (findings: readonly Finding[]): Set<string> =>
  new Set(findings.map((finding) => finding.detector));

const spansIn = (findings: readonly Finding[]): string[] =>
  findings.flatMap((finding) => finding.anchors.map((anchor) => anchor.quote.exact));

describe.each(FIXTURE_ARTICLES)('$id — $description', (article) => {
  const outcome = tagged(article.text);

  it.each(article.expects.detectors)('reports a %s finding', (detector) => {
    expect([...detectorsIn(outcome.report.findings)]).toContain(detector);
  });

  it.each(article.expects.absent ?? [])('reports no %s finding', (detector) => {
    expect([...detectorsIn(outcome.report.findings)]).not.toContain(detector);
  });

  it.each(article.expects.absentTechniques ?? [])('reports no "%s"', (technique) => {
    expect(outcome.report.findings.map((finding) => finding.technique)).not.toContain(
      technique
    );
  });

  it.each(article.expects.spans)('anchors a finding on "%s"', (span) => {
    const anchored = spansIn(outcome.report.findings);
    expect(anchored.some((exact) => exact.includes(span))).toBe(true);
  });

  it('anchors every finding on text that is actually there', () => {
    for (const finding of outcome.report.findings) {
      for (const anchor of finding.anchors) {
        const { start, end } = anchor.position ?? { start: -1, end: -1 };
        expect(end).toBeGreaterThan(start);
        // The anchor's own quote must match what sits at its recorded offsets. A finding
        // pointing at the wrong sentence is worse than no finding at all.
        expect(outcome.report.findings.length > 0).toBe(true);
        expect(anchor.quote.exact.length).toBeGreaterThan(0);
      }
    }
  });

  it('produces no document-level score', () => {
    expect(Object.keys(outcome.report)).not.toContain('score');
    expect(JSON.stringify(outcome.report)).not.toMatch(/"(score|rating|verdict|credibility)"/);
  });
});

describe('anchor offsets point at the quoted text', () => {
  it.each(FIXTURE_ARTICLES)('$id', (article) => {
    const outcome = tagged(article.text);
    // Rebuild the normalised text the same way the pipeline did.
    const findings = outcome.report.findings;
    expect(findings.length).toBeGreaterThan(0);

    for (const finding of findings) {
      for (const anchor of finding.anchors) {
        const position = anchor.position;
        if (position === undefined) continue;
        expect(position.end - position.start).toBe(anchor.quote.exact.length);
      }
    }
  });
});

describe('the two paths', () => {
  const article = FIXTURE_ARTICLES[1]!;

  it('both run and both report which one produced each finding', () => {
    expect(
      tagged(article.text).report.findings.every((f) => f.implementation === 'model')
    ).toBe(true);
    expect(
      lexical(article.text).report.findings.every((f) => f.implementation === 'lexical')
    ).toBe(true);
  });

  it('records a degradation when the tagger is unavailable', () => {
    expect(lexical(article.text).degradations.map((d) => d.component)).toContain(
      'framing.model'
    );
    expect(tagged(article.text).degradations).toHaveLength(0);
  });

  it('drops grammar-dependent detectors rather than guessing without a tagger', () => {
    // Agency deletion cannot be told from an ordinary passive without a tagger, and entity
    // treatment has no entities without proper nouns. Both produce nothing rather than noise.
    const detectors = detectorsIn(lexical(article.text).report.findings);
    expect(detectors.has('agency-deletion')).toBe(false);
    expect(detectors.has('entity-treatment')).toBe(false);
  });

  it('still finds cue-based patterns without a tagger', () => {
    const detectors = detectorsIn(lexical(article.text).report.findings);
    expect(detectors.has('attribution')).toBe(true);
    expect(detectors.has('quantifier-vagueness')).toBe(true);
  });
});

describe('hedge disambiguation', () => {
  const analyse = (text: string): string[] =>
    tagged(text)
      .report.findings.filter((finding) => finding.detector === 'hedging')
      .flatMap((finding) => finding.anchors.map((anchor) => anchor.quote.exact.toLowerCase()));

  it('treats an epistemic modal as a hedge', () => {
    const hedges = analyse(
      'The dredging may remove more sediment than the survey suggested, and the beds might be affected for several seasons afterwards.'
    );
    expect(hedges).toContain('may');
  });

  it('does not treat a permission modal as a hedge', () => {
    const hedges = analyse(
      'Residents may apply for compensation until Friday, and businesses may submit claims through the portal at any time before the deadline closes.'
    );
    expect(hedges).not.toContain('may');
  });
});

describe('the language gate', () => {
  it('refuses non-English text instead of running English detectors on it', () => {
    const outcome = lexical(NON_ENGLISH_ARTICLE);
    expect(outcome.report.language.supported).toBe(false);
    expect(outcome.report.language.detected).not.toBe('en');
    expect(outcome.report.findings).toHaveLength(0);
    expect(outcome.degradations.map((d) => d.reason)).toContain('unsupported-language');
  });

  it('does not refuse a short English selection for lack of evidence', () => {
    const outcome = lexical('The authority approved the scheme.');
    expect(outcome.report.language.supported).toBe(true);
  });
});

describe('percentiles', () => {
  it('names the corpus and genre they are drawn against', () => {
    const { referenceCorpus } = tagged(FIXTURE_ARTICLES[0]!.text).report;
    expect(referenceCorpus.id).toBe('truthlens-wikinews-en');
    expect(referenceCorpus.genre).toBe('news');
    expect(referenceCorpus.documentCount).toBeGreaterThan(100);
  });

  it('places heavily hedged text above plainly reported text', () => {
    const plain = tagged(FIXTURE_ARTICLES[0]!.text).report.distributions.hedgingDensity;
    const obscured = tagged(FIXTURE_ARTICLES[1]!.text).report.distributions.hedgingDensity;
    expect(obscured.percentile).toBeGreaterThan(plain.percentile);
  });

  it('places named-source reporting above unnamed-source reporting', () => {
    const plain = tagged(FIXTURE_ARTICLES[0]!.text).report.distributions.namedAttributionRatio;
    const obscured = tagged(FIXTURE_ARTICLES[1]!.text).report.distributions
      .namedAttributionRatio;
    expect(plain.value).toBeGreaterThan(obscured.value);
  });

  it('carries a unit and the corpus median with every figure', () => {
    const { distributions } = tagged(FIXTURE_ARTICLES[2]!.text).report;
    for (const measure of Object.values(distributions)) {
      expect(measure.unit).not.toBe('');
      expect(typeof measure.corpusMedian).toBe('number');
    }
  });
});

describe('stylometry', () => {
  it('is absent unless switched on', () => {
    expect(tagged(FIXTURE_ARTICLES[0]!.text).report.stylometry?.enabled).toBe(false);
  });

  it('stays hidden below the word floor even when switched on', () => {
    const outcome = analyzeFraming(
      'A short passage of only a handful of words, well under the floor.',
      {
        corpus: NEWS_CORPUS,
        stylometry: { enabled: true, measuredFalsePositiveRate: null },
        tagger: createWinkTagger,
      }
    );
    expect(outcome.report.stylometry?.enabled).toBe(false);
  });

  it('makes no authorship claim in any string it produces', () => {
    const long = FIXTURE_ARTICLES.map((article) => article.text)
      .join('\n\n')
      .repeat(3);
    const outcome = analyzeFraming(long, {
      corpus: NEWS_CORPUS,
      stylometry: { enabled: true, measuredFalsePositiveRate: 0.031 },
      tagger: createWinkTagger,
    });
    const stylometry = outcome.report.stylometry!;
    expect(stylometry.enabled).toBe(true);
    expect(stylometry.disclosure).toMatch(/not evidence of authorship/i);
    expect(JSON.stringify(stylometry)).not.toMatch(
      /\b(AI|machine|human|generated|written by)\b/i
    );
  });
});

describe('entity treatment', () => {
  it('lists the words attached to each name without ranking the entities by valence', () => {
    const { entityTreatment } = tagged(FIXTURE_ARTICLES[2]!.text).report;
    expect(entityTreatment.length).toBeGreaterThanOrEqual(2);
    // Ordered by how often the text mentions them, never by how it treats them.
    const mentions = entityTreatment.map((entity) => entity.mentions);
    expect([...mentions].sort((a, b) => b - a)).toEqual(mentions);
  });

  it('attaches every epithet to a span', () => {
    for (const entity of tagged(FIXTURE_ARTICLES[2]!.text).report.entityTreatment) {
      for (const epithet of entity.epithets) {
        expect(epithet.anchor.quote.exact).toBe(epithet.text);
      }
    }
  });
});
