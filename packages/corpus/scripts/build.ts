/**
 * Derives the reference-corpus percentile curves from English Wikinews.
 *
 * Percentiles are meaningless without a stated baseline, so this produces one, and the panel
 * prints its name and genre next to every figure drawn against it.
 *
 * What gets committed is the curve, a manifest of the articles it was computed from, and this
 * script — never the text. Wikinews is CC BY 2.5 and Wikipedia CC BY-SA 4.0; both are
 * copyleft, and vendoring their prose into an Apache-2.0 repository would put the licence in
 * question for no benefit. The curve is not the corpus, the manifest makes the derivation
 * reproducible, and the bundle stays small (ADR-006).
 *
 *   pnpm --filter @truthlens/corpus build:corpus -- --articles 1200
 *
 * The Wikimedia API is called serially, in batches, with a descriptive User-Agent, and with no
 * attempt to read faster than it wants to be read.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  countWords,
  createWinkTagger,
  modelDocument,
  rawMeasures,
  WINK_MODEL_ID,
  type RawMeasures,
} from '@truthlens/core';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../src/generated');

const API = 'https://en.wikinews.org/w/api.php';
const USER_AGENT =
  'TruthLens-corpus-builder/0.1 (https://github.com/VishnuR23/TruthLens) reference corpus derivation';
const CHUNK = 40;
const CONCURRENCY = 4;

/** Below this a document has no usable sentence statistics. */
const MINIMUM_WORDS = 120;

const argIndex = process.argv.indexOf('--articles');
const target = argIndex === -1 ? 1200 : Number(process.argv[argIndex + 1]);

/**
 * Titles first, then extracts.
 *
 * The API caps whole-article extracts at one page per request regardless of what `exlimit`
 * asks for, so a generator-based batch fetch silently returns text for exactly one article.
 * Listing titles is cheap and batched; the extracts are then fetched a few at a time.
 */
async function listTitles(wanted: number): Promise<string[]> {
  const titles: string[] = [];
  let cursor: string | undefined;

  while (titles.length < wanted) {
    const params = new URLSearchParams({
      action: 'query',
      list: 'allpages',
      apnamespace: '0',
      apfilterredir: 'nonredirects',
      aplimit: '500',
      format: 'json',
      formatversion: '2',
    });
    if (cursor !== undefined) params.set('apcontinue', cursor);

    const response = await fetch(`${API}?${params.toString()}`, {
      headers: { 'User-Agent': USER_AGENT },
    });
    if (!response.ok) throw new Error(`Wikinews API returned ${response.status}`);
    const body = (await response.json()) as {
      query?: { allpages?: Array<{ pageid: number; title: string }> };
      continue?: { apcontinue?: string };
    };

    const page = body.query?.allpages ?? [];
    if (page.length === 0) break;
    titles.push(...page.map((entry) => entry.title));
    if (body.continue?.apcontinue === undefined) break;
    cursor = body.continue.apcontinue;
  }

  return titles.slice(0, wanted);
}

async function fetchExtract(
  title: string
): Promise<{ pageid: number; title: string; text: string } | null> {
  const params = new URLSearchParams({
    action: 'query',
    prop: 'extracts',
    explaintext: '1',
    exlimit: '1',
    titles: title,
    format: 'json',
    formatversion: '2',
  });

  const response = await getWithBackoff(`${API}?${params.toString()}`);
  if (response === null) return null;
  const body = (await response.json()) as {
    query?: {
      pages?: Array<{ pageid?: number; title: string; extract?: string; missing?: boolean }>;
    };
  };
  const page = body.query?.pages?.[0];
  if (page === undefined || page.missing === true || page.extract === undefined) return null;
  return { pageid: page.pageid ?? 0, title: page.title, text: page.extract };
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Wikimedia rate-limits, and a rate-limited request that is silently treated as a missing
 * article produces a corpus that is quietly a fraction of the size it claims. Back off and
 * retry instead; give up loudly rather than quietly.
 */
async function getWithBackoff(url: string, attempts = 4): Promise<Response | null> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (response.ok) return response;
    if (response.status !== 429 && response.status < 500) return null;
    await sleep(500 * 2 ** attempt);
  }
  console.warn(`\n  giving up on ${url.slice(0, 80)}… after ${attempts} attempts`);
  return null;
}

/** Runs `worker` over `items` with a small fixed concurrency. */
async function mapLimit<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      for (let i = next++; i < items.length; i = next++) {
        results.push(await worker(items[i]!));
        await sleep(120);
      }
    })
  );
  return results;
}

/** Removes the boilerplate sections Wikinews appends to every article. */
function cleanArticle(text: string): string {
  const cutAt = text.search(/\n== (Sources|Related news|External links|Sister links) ==/);
  return (cutAt === -1 ? text : text.slice(0, cutAt)).trim();
}

/** 101 breakpoints: the observed value at every percentile from 0 to 100 inclusive. */
function quantiles(values: readonly number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return Array.from({ length: 101 }, () => 0);
  return Array.from({ length: 101 }, (_, p) => {
    const position = (p / 100) * (sorted.length - 1);
    const lower = Math.floor(position);
    const upper = Math.ceil(position);
    const value =
      lower === upper
        ? sorted[lower]!
        : sorted[lower]! + (sorted[upper]! - sorted[lower]!) * (position - lower);
    return Math.round(value * 10000) / 10000;
  });
}

console.log(`Listing Wikinews articles…`);
// Over-fetch titles: many Wikinews pages are stubs that fall below the word floor.
const titles = await listTitles(Math.ceil(target * 2.2));
console.log(`  ${titles.length} titles`);

const manifest: Array<{ pageid: number; title: string }> = [];
const samples: Record<keyof RawMeasures, number[]> = {
  hedgingDensity: [],
  intensifierDensity: [],
  namedAttributionRatio: [],
  sentenceLengthVariance: [],
  emotionalValenceRange: [],
};
let measured = 0;

console.log(`Fetching and measuring up to ${target} articles…`);

for (let offset = 0; offset < titles.length && measured < target; offset += CHUNK) {
  const batch = titles.slice(offset, offset + CHUNK);
  const fetched = await mapLimit(batch, CONCURRENCY, fetchExtract);

  for (const article of fetched) {
    if (article === null || measured >= target) continue;
    const text = cleanArticle(article.text);
    if (countWords(text) < MINIMUM_WORDS) continue;

    // Measured on the tagged path, the same one the panel uses. A corpus built lexically
    // would have no named attributions at all — that detector needs part-of-speech evidence —
    // so every real document would land at the hundredth percentile against a curve of zeros.
    // The model identifier is recorded in the corpus so the baseline stays reproducible.
    const measures = rawMeasures(modelDocument(text, createWinkTagger));
    for (const key of Object.keys(samples) as Array<keyof RawMeasures>) {
      samples[key].push(measures[key]);
    }
    manifest.push({ pageid: article.pageid, title: article.title });
    measured += 1;
  }

  process.stdout.write(`\r  ${measured} articles measured (${offset + batch.length} fetched)`);
}

const corpus = {
  id: 'truthlens-wikinews-en',
  version: '1.0.0',
  genre: 'news' as const,
  displayName: `English Wikinews, ${measured.toLocaleString('en')} articles`,
  documentCount: measured,
  builtWith: { path: 'model' as const, model: WINK_MODEL_ID },
  source: {
    name: 'English Wikinews',
    url: 'https://en.wikinews.org',
    licence: 'CC BY 2.5',
    attribution: 'Wikinews contributors, https://en.wikinews.org, CC BY 2.5',
    note: 'Text is not redistributed. Only the derived percentile curves and the article manifest are committed; re-run scripts/build.ts to reproduce them.',
  },
  units: {
    hedgingDensity: 'hedge cues per 1000 words',
    intensifierDensity: 'intensifiers per 1000 words',
    namedAttributionRatio: 'named share of all attributions',
    sentenceLengthVariance: 'words squared',
    emotionalValenceRange: 'most positive minus most negative sentence',
  },
  quantiles: Object.fromEntries(
    (Object.keys(samples) as Array<keyof RawMeasures>).map((name) => [
      name,
      quantiles(samples[name]),
    ])
  ),
};

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'reference-corpus.json'), `${JSON.stringify(corpus, null, 2)}\n`);
writeFileSync(
  join(OUT, 'manifest.json'),
  `${JSON.stringify({ source: corpus.source, articles: manifest }, null, 2)}\n`
);

console.log('\n\nWrote src/generated/reference-corpus.json and manifest.json\n');
for (const [name, values] of Object.entries(corpus.quantiles)) {
  const curve = values;
  console.log(
    `  ${name.padEnd(24)} p10 ${String(curve[10]).padStart(8)}   median ${String(curve[50]).padStart(8)}   p90 ${String(curve[90]).padStart(8)}`
  );
}
