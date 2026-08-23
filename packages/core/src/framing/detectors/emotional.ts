import { DOWNTONERS, INTENSIFIERS } from '@truthlens/lexicons';
import type { Finding, FramingReport } from '@truthlens/shared';
import { polarityScores } from '../vader.js';

import { buildAnchor } from '../../text/anchor.js';
import type { FramingDocument } from '../document.js';
import { findAnyPhrase, makeFinding } from '../match.js';

/**
 * Emotional appeal, reported as a trajectory rather than an average.
 *
 * The average is the thing that turns into a score. A news report of a disaster and an
 * editorial working an audience up both average negative; what separates them is the shape —
 * where the swings are, how far they go, and whether they track the events being described or
 * the argument being made. So the panel draws the shape and reports the range.
 *
 * VADER is used because it is permissively licensed, needs no model download, and was built
 * for exactly this register. It is also lexicon-based and therefore blind to irony, quoted
 * speech, and negation at any distance.
 */

export interface EmotionalResult {
  readonly findings: readonly Finding[];
  readonly trajectory: FramingReport['sentimentTrajectory'];
  /** Difference between the most positive and most negative sentence. */
  readonly valenceRange: number;
  readonly intensifierCount: number;
}

/** Sentences beyond this magnitude are surfaced individually as findings. */
const STRONG = 0.6;

export function detectEmotionalAppeal(doc: FramingDocument): EmotionalResult {
  const trajectory: Array<{
    anchor: ReturnType<typeof buildAnchor>;
    valence: number;
    arousal: number;
  }> = [];

  for (const sentence of doc.sentences) {
    const text = doc.text.slice(sentence.start, sentence.end);
    if (text.trim() === '') continue;
    const scores = polarityScores(text);
    trajectory.push({
      anchor: buildAnchor(doc.normalized, sentence.start, sentence.end),
      valence: round(scores.compound),
      // Arousal is not something VADER measures. The share of the sentence carrying any
      // affect at all is the closest honest proxy, and it is labelled as intensity of
      // affective wording rather than as arousal in the interface.
      arousal: round(scores.pos + scores.neg),
    });
  }

  const valences = trajectory.map((point) => point.valence);
  const valenceRange =
    valences.length === 0 ? 0 : round(Math.max(...valences) - Math.min(...valences));

  const intensifiers = findAnyPhrase(
    doc.text,
    [...INTENSIFIERS, ...DOWNTONERS].map((text) => ({ text }))
  );

  const findings: Finding[] = [];

  const strong = trajectory.filter((point) => Math.abs(point.valence) >= STRONG);
  if (strong.length > 0) {
    findings.push(
      makeFinding(doc, {
        detector: 'emotional-appeal',
        technique: 'strongly valenced sentence',
        explanation: `${strong.length} ${strong.length === 1 ? 'sentence carries' : 'sentences carry'} strongly positive or negative wording. Whether that matches the events described is for you to judge.`,
        docsAnchor: 'detectors#emotional-appeal',
        spans: strong.map((point) => ({
          start: point.anchor.position?.start ?? 0,
          end: point.anchor.position?.end ?? 0,
        })),
      })
    );
  }

  if (intensifiers.length >= 3) {
    findings.push(
      makeFinding(doc, {
        detector: 'emotional-appeal',
        technique: 'intensifier density',
        explanation:
          'Degree adverbs amplify or soften descriptions without adding information about them.',
        docsAnchor: 'detectors#emotional-appeal',
        spans: intensifiers.map((hit) => ({ start: hit.start, end: hit.end })),
      })
    );
  }

  return { findings, trajectory, valenceRange, intensifierCount: intensifiers.length };
}

const round = (value: number): number => Math.round(value * 1000) / 1000;
