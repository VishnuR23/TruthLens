import { TECHNIQUE_CUES, TECHNIQUE_EXPLANATION, type Technique } from '@truthlens/lexicons';
import type { Finding } from '@truthlens/shared';

import { sentenceAt, type FramingDocument } from '../document.js';
import { findAnyPhrase, makeFinding, type Hit } from '../match.js';

/**
 * Propaganda-technique cues, named with the SemEval-2020 Task 11 taxonomy.
 *
 * A match means the characteristic wording of a technique is present in that span. It does not
 * mean the writer was doing propaganda, that the sentence is false, or that the choice was
 * deliberate — a dredging programme can genuinely be unprecedented. The panel shows the span,
 * names the technique, and says what the technique is. It does not accuse anyone of using it.
 */

export interface LoadedLanguageResult {
  readonly findings: readonly Finding[];
  readonly cueCount: number;
}

/**
 * Ambiguous cues need the tagger. "Toxic" is loaded in "a toxic culture of secrecy" and
 * literal in "toxic waste"; the difference is whether it modifies a concrete noun.
 */
const CONCRETE_CONTEXTS: Record<string, readonly string[]> = {
  toxic: [
    'waste',
    'chemical',
    'chemicals',
    'gas',
    'fumes',
    'substance',
    'algae',
    'spill',
    'metal',
  ],
  assault: ['charge', 'charges', 'conviction', 'case', 'victim', 'rifle', 'weapon'],
  threat: ['assessment', 'level', 'actor', 'detection', 'intelligence'],
  dangerous: ['goods', 'driving', 'dogs', 'substances', 'materials', 'chemicals'],
  historic: [
    'building',
    'buildings',
    'site',
    'sites',
    'district',
    'centre',
    'center',
    'monument',
  ],
  radical: ['surgery', 'change', 'reform', 'departure', 'rethink'],
  stunning: ['scenery', 'views', 'view', 'landscape', 'photography', 'dress'],
  convenient: ['location', 'access', 'parking', 'time', 'store'],
  supposed: ['to'],
};

function admissible(
  doc: FramingDocument,
  hit: Hit,
  cue: { text: string; needsDisambiguation?: boolean }
): boolean {
  if (cue.needsDisambiguation !== true) return true;
  if (doc.mode === 'lexical') return false;

  const following = doc.tokens
    .filter((token) => token.start >= hit.end && token.start < hit.end + 24)
    .slice(0, 2);
  const literal = CONCRETE_CONTEXTS[cue.text.toLowerCase()] ?? [];
  return !following.some(
    (token) => literal.includes(token.normal) || literal.includes(token.lemma)
  );
}

export function detectLoadedLanguage(doc: FramingDocument): LoadedLanguageResult {
  const hits = findAnyPhrase(doc.text, TECHNIQUE_CUES).filter((hit) =>
    admissible(doc, hit, hit.cue)
  );

  const byTechnique = new Map<Technique, Array<Hit & { cue: { technique: Technique } }>>();
  for (const hit of hits) {
    const existing = byTechnique.get(hit.cue.technique);
    if (existing === undefined) byTechnique.set(hit.cue.technique, [hit]);
    else existing.push(hit);
  }

  const findings: Finding[] = [...byTechnique.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .map(([technique, matches]) =>
      makeFinding(doc, {
        detector: 'loaded-language',
        technique,
        explanation: TECHNIQUE_EXPLANATION[technique],
        docsAnchor: `detectors#${technique.replace(/[^a-z]+/gi, '-').toLowerCase()}`,
        spans: matches.flatMap((match) => {
          const sentence = sentenceAt(doc, match.start);
          return sentence === undefined
            ? [{ start: match.start, end: match.end }]
            : [
                { start: match.start, end: match.end },
                { start: sentence.start, end: sentence.end },
              ];
        }),
      })
    );

  return { findings, cueCount: hits.length };
}
