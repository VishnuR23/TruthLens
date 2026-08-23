import winkNLP, { type Document, type Tokens } from 'wink-nlp';
import model from 'wink-eng-lite-web-model';

import type { Tagger } from './document.js';

/**
 * The wink-nlp adapter.
 *
 * wink is the only "model" in Panel C: a lite English model, a few megabytes, pure JavaScript,
 * synchronous, bundled with the extension. It gives part-of-speech tags and lemmas, which is
 * what separates a hedge from a permission and an agentless passive from an ordinary one.
 *
 * It exposes no character offsets. They are reconstructed by walking the preceding-whitespace
 * lengths, which reproduces the input exactly — asserted in the tests, because every anchor in
 * the panel is built on it.
 */

let cached: ReturnType<typeof winkNLP> | undefined;

function instance(): ReturnType<typeof winkNLP> {
  // The model is a few megabytes to instantiate and the result is stateless, so it is built
  // once per context rather than per analysis.
  cached ??= winkNLP(model);
  return cached;
}

/*
 * wink exposes `its.lemma`, `its.pos` and friends as plain functions hanging off a namespace
 * object, and they are passed to `out()` unbound by design — that is the documented API. The
 * unbound-method rule cannot tell them from methods that need a receiver.
 */
/* eslint-disable @typescript-eslint/unbound-method */
export function createWinkTagger(text: string): Tagger {
  const nlp = instance();
  const { its } = nlp;
  const doc: Document = nlp.readDoc(text);

  const tokens = doc.tokens();
  const sentenceTokenSpans: Array<readonly [number, number]> = [];
  doc.sentences().each((sentence: { out: (as: unknown) => unknown }) => {
    const span = sentence.out(its.span) as [number, number];
    sentenceTokenSpans.push([span[0], span[1]]);
  });

  // wink-nlp types `its.lemma` and friends as functions that receive the model addons, which
  // its own `out()` signature does not admit. The runtime call is the documented one; the cast
  // is to the parameter type `out()` actually accepts.
  const as = (accessor: unknown): Parameters<Tokens['out']>[0] =>
    accessor as Parameters<Tokens['out']>[0];

  return {
    values: tokens.out(),
    lemmas: tokens.out(as(its.lemma)) as unknown as string[],
    posTags: tokens.out(as(its.pos)) as unknown as string[],
    precedingSpaces: tokens.out(as(its.precedingSpaces)) as unknown as string[],
    sentenceTokenSpans,
  };
}

/* eslint-enable @typescript-eslint/unbound-method */

/** Recorded in the corpus metadata and in `Analysis.reproducibility`. */
export const WINK_MODEL_ID = 'wink-eng-lite-web-model';
