import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { NEWS_CORPUS } from '@truthlens/corpus';
import { TECHNIQUE_CUES } from '@truthlens/lexicons';
import { describe, expect, it } from 'vitest';

import { analyzeFraming } from './index.js';
import { createWinkTagger } from './wink.js';
import { FIXTURE_ARTICLES } from './__fixtures__/articles.js';

/**
 * Every finding links into docs/DETECTORS.md, and that link is where a reader goes to find out
 * what the finding does not mean. A dead fragment sends them to the top of a long page, which
 * is exactly the moment they stop reading and keep the headline.
 *
 * So the anchors are checked against the file rather than trusted.
 */

const DOCS = readFileSync(
  fileURLToPath(new URL('../../../../docs/DETECTORS.md', import.meta.url)),
  'utf8'
);

/** GitHub's heading-to-fragment rule, for the subset of characters this file uses. */
const headingAnchors = new Set(
  [...DOCS.matchAll(/^#{1,6}\s+(.+)$/gmu)].map(([, heading]) =>
    heading!
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .trim()
      .replace(/\s+/gu, '-')
  )
);

const fragmentOf = (docsAnchor: string): string => docsAnchor.split('#')[1] ?? '';

describe('docs/DETECTORS.md', () => {
  const findings = FIXTURE_ARTICLES.flatMap(
    (article) =>
      analyzeFraming(article.text, {
        corpus: NEWS_CORPUS,
        stylometry: { enabled: false, measuredFalsePositiveRate: null },
        tagger: createWinkTagger,
      }).report.findings
  );

  it('has a section for every finding the fixtures produce', () => {
    expect(findings.length).toBeGreaterThan(0);
    for (const finding of findings) {
      expect(finding.docsAnchor.startsWith('detectors#')).toBe(true);
      expect(headingAnchors).toContain(fragmentOf(finding.docsAnchor));
    }
  });

  it('has a section for every propaganda technique the lexicon can report', () => {
    const techniques = new Set(TECHNIQUE_CUES.map((cue) => cue.technique));
    for (const technique of techniques) {
      expect(headingAnchors).toContain(technique.replace(/[^a-z]+/gi, '-').toLowerCase());
    }
  });

  it('says what the detectors are not, near the top', () => {
    expect(DOCS.slice(0, 2000)).toMatch(/do not read meaning, intent, or truth/i);
  });
});
