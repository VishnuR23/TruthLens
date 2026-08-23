import type { Finding, FramingReport } from '@truthlens/shared';
import { compoundValence } from '../vader.js';

import { tokensOf, type FramingDocument, type FramingToken } from '../document.js';
import { makeFinding } from '../match.js';

/**
 * Entity treatment: the descriptive language a text attaches to each name.
 *
 * This is the honest version of "bias detection". It shows that an article calls one party
 * "long-established" and another "vocal", with the spans, and stops there. Whether the
 * difference is warranted is a question about the world, not about the text, and this tool
 * has nothing to say about it.
 *
 * It is also the most misusable output in the product, which is why the panel renders it
 * collapsed, without a valence number, and without any ordering that implies a winner
 * (ADR-014). The measured valence stays in the export so the measure is auditable.
 *
 * Needs the tagger. Without proper nouns there are no entities, and the detector returns
 * nothing rather than pattern-matching capitalised words — which would treat every sentence
 * opener as a person.
 */

export interface EntityTreatmentResult {
  readonly findings: readonly Finding[];
  readonly entities: FramingReport['entityTreatment'];
}

interface Mention {
  readonly name: string;
  /** Index of the first token of the name. */
  readonly tokenIndex: number;
  /** Index of the last token of the name. Not the same token for multi-word names. */
  readonly endTokenIndex: number;
  readonly sentence: number;
}

/** Capitalised words that a tagger commonly mislabels as proper nouns. */
const NOT_ENTITIES = new Set([
  'the',
  'a',
  'an',
  'and',
  'but',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
  'mr',
  'mrs',
  'ms',
  'dr',
]);

export function detectEntityTreatment(doc: FramingDocument): EntityTreatmentResult {
  if (doc.mode === 'lexical') return { findings: [], entities: [] };

  const mentions = collectMentions(doc);

  // Grouped by the head of the name — the last proper noun in the run — so that "Northport
  // Harbour Authority" and a later "Northport" are one entity rather than two. Articles
  // introduce a full name once and shorten it afterwards, and counting those separately would
  // make almost every real entity look like it was mentioned once.
  const byHead = new Map<string, Mention[]>();
  for (const mention of mentions) {
    const head = mention.name.split(' ').pop()!.toLowerCase();
    const existing = byHead.get(head);
    if (existing === undefined) byHead.set(head, [mention]);
    else existing.push(mention);
  }

  const entities: FramingReport['entityTreatment'] = [];

  for (const occurrences of byHead.values()) {
    // The longest form is the one to display: "Estuary Watch", not "Watch".
    const name = occurrences
      .map((mention) => mention.name)
      .reduce((longest, candidate) =>
        candidate.length > longest.length ? candidate : longest
      );

    const epithets = occurrences.flatMap((mention) => describedBy(doc, mention));
    if (epithets.length === 0) continue;

    const valence = averageValence(epithets.map((epithet) => epithet.text));

    entities.push({
      entity: name,
      epithets: epithets.map((epithet) => ({
        text: epithet.text,
        anchor: epithet.anchor,
        relation: epithet.relation,
      })),
      mentions: occurrences.length,
      valence,
    });
  }

  // Sorted by mention count — how often the text talks about something — rather than by
  // valence, which would rank entities by how badly the article treats them.
  entities.sort((a, b) => b.mentions - a.mentions);

  const findings: Finding[] =
    entities.length < 2
      ? []
      : [
          makeFinding(doc, {
            detector: 'entity-treatment',
            technique: 'differing description of named entities',
            explanation:
              'The text attaches different descriptive language to different names. That may be accurate reporting or it may not; the words are listed so you can decide.',
            docsAnchor: 'detectors#entity-treatment',
            spans: entities
              .flatMap((entity) => entity.epithets)
              .map((epithet) => ({
                start: epithet.anchor.position?.start ?? 0,
                end: epithet.anchor.position?.end ?? 0,
              }))
              .filter((span) => span.end > span.start),
          }),
        ];

  return { findings, entities };
}

/** Title case, not shouting: "Watch" but not "WATCH" and not "watch". */
function isTitleCased(value: string): boolean {
  const first = value[0];
  if (first === undefined || first.toLowerCase() === first) return false;
  return value.slice(1) === value.slice(1).toLowerCase() && /^[\p{L}]+$/u.test(value);
}

function collectMentions(doc: FramingDocument): Mention[] {
  const mentions: Mention[] = [];

  for (let i = 0; i < doc.tokens.length; i += 1) {
    const token = doc.tokens[i]!;
    if (token.pos !== 'PROPN' || NOT_ENTITIES.has(token.normal) || token.normal.length < 3) {
      continue;
    }
    // Join a run of proper nouns: "Northport Harbour Authority" is one entity.
    //
    // The run also swallows a following title-cased token that the tagger did not call a
    // proper noun, provided it is not the first word of its sentence. wink's lite model tags
    // the second word of "Estuary Watch" as a verb, which without this splits the name in two
    // and then reports "Watch" as something the article says Estuary *did*.
    let last = i;
    while (last + 1 < doc.tokens.length) {
      const next = doc.tokens[last + 1]!;
      const partOfName =
        next.pos === 'PROPN' ||
        (isTitleCased(next.value) && next.sentence === doc.tokens[last]!.sentence);
      if (!partOfName) break;
      last += 1;
    }

    const name = doc.tokens
      .slice(i, last + 1)
      .map((part) => part.value)
      .join(' ');
    mentions.push({ name, tokenIndex: i, endTokenIndex: last, sentence: token.sentence });
    i = last;
  }

  return mentions;
}

interface Epithet {
  readonly text: string;
  readonly anchor: FramingReport['entityTreatment'][number]['epithets'][number]['anchor'];
  readonly relation: 'adjective' | 'appositive' | 'verb' | 'role-label';
}

/**
 * Words attached to a mention: adjectives immediately before it, the verb it governs, and a
 * role noun preceding it. Deliberately local — a dependency parse would find more, and wink's
 * lite model does not provide one, so the detector reports what it can see and no more.
 */
function describedBy(doc: FramingDocument, mention: Mention): Epithet[] {
  const found: Epithet[] = [];
  const sentence = doc.sentences[mention.sentence];
  if (sentence === undefined) return found;
  const tokens = tokensOf(doc, sentence);
  const local = tokens.findIndex(
    (token) => token.start === doc.tokens[mention.tokenIndex]!.start
  );
  if (local === -1) return found;
  // The verb a name governs sits after the *whole* name, not after its first word.
  const localEnd = tokens.findIndex(
    (token) => token.start === doc.tokens[mention.endTokenIndex]!.start
  );
  if (localEnd === -1) return found;

  const push = (token: FramingToken, relation: Epithet['relation']): void => {
    found.push({
      text: token.value,
      anchor: {
        quote: {
          exact: token.value,
          prefix: doc.text.slice(Math.max(0, token.start - 32), token.start),
          suffix: doc.text.slice(token.end, Math.min(doc.text.length, token.end + 32)),
        },
        position: { start: token.start, end: token.end },
      },
      relation,
    });
  };

  // Adjectives and role nouns immediately before the name: "the vocal campaign group X".
  for (let i = local - 1; i >= Math.max(0, local - 3); i -= 1) {
    const token = tokens[i]!;
    if (token.pos === 'ADJ') push(token, 'adjective');
    else if (token.pos === 'NOUN') push(token, 'role-label');
    else if (token.pos !== 'DET' && token.pos !== 'ADV') break;
  }

  // The verb the name governs: "the group has repeatedly opposed".
  for (let i = localEnd + 1; i < Math.min(tokens.length, localEnd + 4); i += 1) {
    const token = tokens[i]!;
    if (token.pos === 'VERB') {
      push(token, 'verb');
      break;
    }
    if (token.pos !== 'AUX' && token.pos !== 'ADV' && token.pos !== 'PART') break;
  }

  return found;
}

function averageValence(words: readonly string[]): number {
  if (words.length === 0) return 0;
  const total = words.reduce((sum, word) => sum + compoundValence(word), 0);
  return Math.round((total / words.length) * 1000) / 1000;
}
