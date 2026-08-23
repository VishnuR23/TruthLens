import {
  BOOSTER_PHRASES,
  BOOSTERS,
  DEONTIC_FOLLOWERS,
  HEDGE_PHRASES,
  HEDGES,
} from '@truthlens/lexicons';
import type { Finding } from '@truthlens/shared';

import { sentenceAt, tokensOf, type FramingDocument, type FramingToken } from '../document.js';
import { findAnyPhrase, makeFinding, type Hit } from '../match.js';

/**
 * Hedging and boosting.
 *
 * The interesting work is not finding "may" — it is deciding whether this "may" is epistemic.
 * "The dredging may remove sediment" hedges a claim; "residents may apply until Friday" grants
 * permission. Cue-only matching cannot tell them apart, and a panel full of false hedges is
 * a panel a reader stops believing.
 *
 * On the tagged path, ambiguous cues are admitted only with grammatical evidence. On the
 * lexical path they are dropped entirely — an undercount is honest in a way a guess is not,
 * and the finding records which path produced it.
 */

interface CueMatch {
  readonly hit: Hit;
  readonly category: string;
}

/**
 * Whether an ambiguous modal is epistemic here.
 *
 * The test looks for evidence of the *deontic* reading and admits the modal otherwise, rather
 * than the reverse. Requiring positive evidence of the epistemic reading sounds more careful
 * and is worse in practice: it depends on identifying the subject, and the tagger frequently
 * does not give one that is usable — in "the dredging may remove sediment" it tags "dredging"
 * as a verb, so a subject-based test finds nothing and silently drops a real hedge.
 *
 * Deontic modals grant permission or impose obligation on somebody, and in news prose they
 * take a small, recognisable set of verbs: apply, register, appeal, submit. Those are listed.
 * Everything else is read as scoping a proposition.
 *
 * The cost is over-firing on genuine permission constructions built from verbs not in that
 * list. That is an over-count of hedging in a density figure, which is visible in the spans;
 * the alternative was an under-count that is not visible anywhere.
 */
function modalIsEpistemic(tokens: readonly FramingToken[], index: number): boolean {
  const following = tokens.slice(index + 1, index + 4);
  const nextVerb = following.find((token) => token.pos === 'VERB' || token.pos === 'AUX');
  if (nextVerb === undefined) return false;
  return !DEONTIC_FOLLOWERS.has(nextVerb.lemma);
}

/** Ambiguous non-modal cues admitted on part-of-speech alone. */
function cueIsEpistemic(token: FramingToken | undefined, category: string): boolean {
  if (token === undefined) return false;
  switch (category) {
    case 'adverb':
      return token.pos === 'ADV';
    case 'adjective':
      return token.pos === 'ADJ';
    case 'epistemic-verb':
      return token.pos === 'VERB' || token.pos === 'AUX';
    case 'approximator':
      // "about 240,000" approximates; "a report about dredging" does not.
      return token.pos === 'ADV' || token.pos === 'NUM' || token.pos === 'DET';
    default:
      return true;
  }
}

function tokenStartingAt(doc: FramingDocument, offset: number): number {
  return doc.tokens.findIndex((token) => token.start === offset);
}

function admit(
  doc: FramingDocument,
  hit: Hit,
  cue: { needsDisambiguation?: boolean; category: string }
): boolean {
  if (cue.needsDisambiguation !== true) return true;
  if (doc.mode === 'lexical') return false;

  const index = tokenStartingAt(doc, hit.start);
  if (index === -1) return false;
  const token = doc.tokens[index]!;
  const sentence = sentenceAt(doc, hit.start);
  const sentenceTokens = sentence === undefined ? doc.tokens : tokensOf(doc, sentence);
  const localIndex = sentenceTokens.indexOf(token);

  if (cue.category === 'modal') {
    return localIndex !== -1 && modalIsEpistemic(sentenceTokens, localIndex);
  }
  return cueIsEpistemic(token, cue.category);
}

function collect(
  doc: FramingDocument,
  cues: ReadonlyArray<{ text: string; category: string; needsDisambiguation?: boolean }>
): CueMatch[] {
  return findAnyPhrase(doc.text, cues)
    .filter((hit) => admit(doc, hit, hit.cue))
    .map((hit) => ({ hit, category: hit.cue.category }));
}

export interface HedgingResult {
  readonly findings: readonly Finding[];
  readonly hedgeCount: number;
  readonly boosterCount: number;
}

const HEDGE_EXPLANATION: Record<string, string> = {
  modal: 'A modal verb marks this as possible rather than established.',
  'epistemic-verb': 'The claim is framed as inference or report rather than as observation.',
  adverb: 'An adverb weakens how strongly the claim is being made.',
  adjective: 'An adjective marks the claim as uncertain.',
  approximator: 'The quantity or boundary here is approximate.',
  'self-attribution': "The claim is attributed to the writer's own view.",
};

const BOOSTER_EXPLANATION: Record<string, string> = {
  modal: 'A modal asserts this as necessary rather than likely.',
  'factive-verb': 'The verb presents the proposition as established fact.',
  adverb: 'An adverb closes down the space for the claim being wrong.',
  adjective: 'An adjective asserts the claim is beyond question.',
};

export function detectHedgingAndBoosting(doc: FramingDocument): HedgingResult {
  const hedges = collect(doc, [...HEDGES, ...HEDGE_PHRASES]);
  const boosters = collect(doc, [...BOOSTERS, ...BOOSTER_PHRASES]);

  // One finding per cue category rather than per occurrence: forty separate "a hedge here"
  // entries is a wall, and the panel needs to be readable to be read.
  const findings: Finding[] = [];

  for (const [category, matches] of groupBy(hedges)) {
    findings.push(
      makeFinding(doc, {
        detector: 'hedging',
        technique: `hedging — ${category}`,
        explanation: HEDGE_EXPLANATION[category] ?? 'This weakens commitment to the claim.',
        docsAnchor: 'detectors#hedging-and-boosting',
        spans: matches.map((match) => match.hit),
      })
    );
  }

  for (const [category, matches] of groupBy(boosters)) {
    findings.push(
      makeFinding(doc, {
        detector: 'boosting',
        technique: `boosting — ${category}`,
        explanation:
          BOOSTER_EXPLANATION[category] ?? 'This asserts the claim without reservation.',
        docsAnchor: 'detectors#hedging-and-boosting',
        spans: matches.map((match) => match.hit),
      })
    );
  }

  return { findings, hedgeCount: hedges.length, boosterCount: boosters.length };
}

function groupBy(matches: readonly CueMatch[]): Array<[string, CueMatch[]]> {
  const groups = new Map<string, CueMatch[]>();
  for (const match of matches) {
    const existing = groups.get(match.category);
    if (existing === undefined) groups.set(match.category, [match]);
    else existing.push(match);
  }
  return [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
}
