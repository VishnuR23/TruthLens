import { NEWS_CORPUS } from '@truthlens/corpus';
import { describe, expect, it } from 'vitest';

import { analyzeFraming } from './index.js';
import { createWinkTagger } from './wink.js';
import { FIXTURE_ARTICLES } from './__fixtures__/articles.js';

/**
 * The budget from the brief: p95 under 1.2 s on the tagged path with the model warm, and under
 * 200 ms on the lexical path. Both are wall-clock on the analysis itself; the model load is
 * excluded because it happens once per service-worker lifetime, and it is measured separately.
 *
 * The thresholds here are the budget, not the measured time — on this machine the tagged path
 * runs about two orders of magnitude inside it. A test that asserted the measured time would
 * fail on slower hardware for no reason. What this catches is an accidental quadratic.
 */

const OFF = { enabled: false, measuredFalsePositiveRate: null } as const;

/** ~1,900 words: a long feature, well above a typical selection. */
const LONG = FIXTURE_ARTICLES.map((article) => article.text)
  .join('\n\n')
  .repeat(5);

function p95(run: () => void, iterations: number): number {
  const times: number[] = [];
  for (let i = 0; i < iterations; i += 1) {
    const started = performance.now();
    run();
    times.push(performance.now() - started);
  }
  times.sort((a, b) => a - b);
  return times[Math.min(times.length - 1, Math.ceil(times.length * 0.95) - 1)]!;
}

describe('performance budget', () => {
  it('runs the tagged path inside 1.2 s with the model warm', () => {
    // Warm: the budget is per analysis, and the model is instantiated once per context.
    createWinkTagger('warm the model');
    const measured = p95(
      () =>
        void analyzeFraming(LONG, {
          corpus: NEWS_CORPUS,
          stylometry: OFF,
          tagger: createWinkTagger,
        }),
      20
    );
    expect(measured).toBeLessThan(1200);
  });

  it('runs the lexical path inside 200 ms', () => {
    const measured = p95(
      () => void analyzeFraming(LONG, { corpus: NEWS_CORPUS, stylometry: OFF }),
      20
    );
    expect(measured).toBeLessThan(200);
  });
});
