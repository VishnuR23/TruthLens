import type { ReferenceCorpus } from '@truthlens/core';

import corpus from './generated/reference-corpus.json' with { type: 'json' };

/**
 * The reference corpus the panel draws percentiles against.
 *
 * Derived statistics only. The text it was computed from is Wikinews, which is CC BY 2.5 —
 * copyleft — so what ships is the percentile curve, the manifest of which articles produced
 * it, and the script that rebuilds it (ADR-006). Anyone can reproduce the numbers; nobody
 * needs our copy of the prose.
 *
 * One genre. Opinion and blog writing have no permissively-licensed corpus we could find, so
 * they are measured against the news baseline and the panel names the baseline next to every
 * figure rather than pretending the comparison is neutral.
 */
export const NEWS_CORPUS: ReferenceCorpus = corpus as ReferenceCorpus;

/** Attribution required by CC BY 2.5, displayed in the options page. */
export const CORPUS_ATTRIBUTION = corpus.source.attribution;

export { default as corpusMetadata } from './generated/reference-corpus.json' with { type: 'json' };
