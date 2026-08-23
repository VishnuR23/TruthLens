import type { Finding } from '@truthlens/shared';

import { tokensOf, type FramingDocument, type FramingToken } from '../document.js';
import { makeFinding } from '../match.js';

/**
 * Agency deletion: constructions that describe an action without saying who acted.
 *
 * "Mistakes were made." "The shooting occurred." "Objections were dismissed ahead of the
 * vote." Each is grammatical, each is sometimes the only honest option — the actor may be
 * genuinely unknown — and each removes the question of who from a sentence that would
 * otherwise raise it.
 *
 * Regex alone produces garbage here. "Was made" matches in "the announcement was made by the
 * authority", which names its actor perfectly well. The whole detector turns on whether a
 * `by`-phrase follows, so it needs the tagger and produces nothing without it.
 */

export interface AgencyResult {
  readonly findings: readonly Finding[];
  readonly agentlessPassives: number;
  readonly nominalisations: number;
}

const BE_LEMMAS = new Set(['be', 'get', 'become']);

/** Suffixes that turn a verb into an event noun, hiding the actor inside the noun phrase. */
const NOMINALISING_SUFFIXES = ['tion', 'sion', 'ment', 'ance', 'ence', 'ing'];

/** Nouns ending in a nominalising suffix that are not nominalisations of an action. */
const NOT_NOMINALISATIONS = new Set([
  'building',
  'morning',
  'evening',
  'meeting',
  'ceiling',
  'string',
  'thing',
  'king',
  'ring',
  'nothing',
  'something',
  'everything',
  'during',
  'spring',
  'wing',
  'sterling',
  'shilling',
  'station',
  'nation',
  'ration',
  'portion',
  'position',
  'condition',
  'tradition',
  'question',
  'mention',
  'section',
  'fraction',
  'function',
  'motion',
  'notion',
  'option',
  'region',
  'government',
  'department',
  'moment',
  'element',
  'document',
  'instrument',
  'parliament',
  'distance',
  'balance',
  'finance',
  'chance',
  'science',
  'audience',
  'experience',
  'sentence',
  'evidence',
  'conference',
  'difference',
  'reference',
  'presence',
  'residence',
  'influence',
]);

export function detectAgencyDeletion(doc: FramingDocument): AgencyResult {
  if (doc.mode === 'lexical') {
    // Without a tagger there is no way to tell an agentless passive from one that names its
    // actor, and a false "this hides who did it" is worse than a missing finding.
    return { findings: [], agentlessPassives: 0, nominalisations: 0 };
  }

  const findings: Finding[] = [];
  let agentlessPassives = 0;
  let nominalisations = 0;

  for (const sentence of doc.sentences) {
    const tokens = tokensOf(doc, sentence);

    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i]!;
      if (!(token.pos === 'AUX' || token.pos === 'VERB') || !BE_LEMMAS.has(token.lemma))
        continue;

      const participle = nextParticiple(tokens, i);
      if (participle === undefined) continue;
      if (hasByAgent(tokens, tokens.indexOf(participle))) continue;

      agentlessPassives += 1;
      findings.push(
        makeFinding(doc, {
          detector: 'agency-deletion',
          technique: 'agentless passive',
          explanation:
            'This records what happened without saying who did it. The actor may be unknown, or may simply be absent from the sentence.',
          docsAnchor: 'detectors#agency-deletion',
          spans: [
            { start: token.start, end: participle.end },
            { start: sentence.start, end: sentence.end },
          ],
        })
      );
    }

    for (const token of tokens) {
      if (token.pos !== 'NOUN' || !isNominalisation(token)) continue;
      nominalisations += 1;
    }
  }

  // Nominalisations are reported as one finding: individually they are unremarkable, and in
  // quantity they are the same move as the passive made at the level of the noun phrase.
  const nominalisationSpans = doc.tokens
    .filter((token) => token.pos === 'NOUN' && isNominalisation(token))
    .slice(0, 12)
    .map((token) => ({ start: token.start, end: token.end }));

  if (nominalisationSpans.length >= 3) {
    findings.push(
      makeFinding(doc, {
        detector: 'agency-deletion',
        technique: 'nominalisation',
        explanation:
          'Actions are written as nouns rather than as things someone did, which leaves the actor out of the sentence.',
        docsAnchor: 'detectors#agency-deletion',
        spans: nominalisationSpans,
      })
    );
  }

  return { findings, agentlessPassives, nominalisations };
}

function nextParticiple(
  tokens: readonly FramingToken[],
  from: number
): FramingToken | undefined {
  // Allow an adverb or two between the auxiliary and the participle: "were quietly dismissed".
  for (let i = from + 1; i < Math.min(from + 4, tokens.length); i += 1) {
    const token = tokens[i]!;
    if (token.pos === 'ADV' || token.pos === 'PART') continue;
    if (token.pos !== 'VERB') return undefined;
    // wink-nlp does not expose morphological features, so the participle is identified by the
    // form differing from the lemma in the way an -ed or irregular participle does.
    return token.normal.endsWith('ed') || token.normal !== token.lemma ? token : undefined;
  }
  return undefined;
}

/** "were dismissed by the council" names its actor and is not agency deletion. */
function hasByAgent(tokens: readonly FramingToken[], participleIndex: number): boolean {
  if (participleIndex === -1) return false;
  return tokens
    .slice(participleIndex + 1, participleIndex + 4)
    .some((token) => token.normal === 'by' && token.pos === 'ADP');
}

function isNominalisation(token: FramingToken): boolean {
  const word = token.normal;
  if (word.length < 7 || NOT_NOMINALISATIONS.has(word)) return false;
  return NOMINALISING_SUFFIXES.some((suffix) => word.endsWith(suffix));
}
