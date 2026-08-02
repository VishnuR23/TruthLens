import type { Claim, Degradation, Source } from '@veritas-lens/shared';

import type { CaptureFailure } from '../messages.js';

/**
 * Every user-facing sentence in the panel, in one file, because the wording is the safety
 * mechanism. None of these strings maps a state onto a truth value, and the second line of
 * each evidence state exists so that a screenshot of the first line cannot stand alone.
 */

export const EVIDENCE_STATE: Record<Claim['state'], { label: string; meaning: string }> = {
  'corroborated-multi-source': {
    label: 'Sources under separate ownership say the same thing',
    meaning:
      'This does not mean the claim is true. Independent outlets can be independently wrong, and often are early in a story.',
  },
  'corroborated-single-source': {
    label: 'Everything we found traces back to one owner',
    meaning:
      'Several documents, one owning entity. Repetition is not corroboration, and this is the shape a syndicated story makes.',
  },
  contested: {
    label: 'The sources we found disagree with each other',
    meaning: 'Both positions are listed below. We are not adjudicating between them.',
  },
  contradicted: {
    label: 'A source we found contradicts this',
    meaning:
      'This does not mean the claim is false. It means at least one document we read disagrees, and it is shown below so you can weigh it yourself.',
  },
  'no-evidence-found': {
    label: 'We found nothing to read',
    meaning:
      'This does not mean the claim is unfounded. Our retrievers may be bad at this topic, the relevant sources may be paywalled, or the claim may be too recent.',
  },
  'not-verifiable-by-retrieval': {
    label: 'Not something retrieval can settle',
    meaning:
      'For a large share of the claims worth arguing about, this is the correct and complete answer.',
  },
};

export const STANCE: Record<Source['stance'], string> = {
  supports: 'agrees',
  contradicts: 'disagrees',
  contextualizes: 'adds context',
  unrelated: 'unrelated',
  unrated: 'not classified',
};

export const SKIPPED_REASON: Record<string, string> = {
  opinion: 'opinion',
  prediction: 'prediction',
  'value-judgment': 'value judgement',
  'not-checkworthy': 'nothing to check',
  'too-vague': 'too vague to check',
};

export const CAPTURE_FAILURE: Record<CaptureFailure, { title: string; body: string }> = {
  'no-selection': {
    title: 'Nothing selected',
    body: 'Select the text you want to look at, then press Cmd+Shift+K or use the right-click menu.',
  },
  'selection-empty': {
    title: 'That selection has no text',
    body: 'The highlighted region contains no readable text. Try selecting a sentence or paragraph.',
  },
  'no-active-tab': {
    title: 'No page to read',
    body: 'Open the page you want to look at and try again.',
  },
  'restricted-page': {
    title: 'Chrome will not let extensions read this page',
    body: 'Browser settings pages, the Web Store, and other extensions are off limits. This is a Chrome rule, not a judgement about the page.',
  },
  'script-not-reachable': {
    title: 'Could not read the page',
    body: 'The page did not respond. Reload it and try again.',
  },
};

export const DEGRADATION_COMPONENT: Record<Degradation['component'], string> = {
  'framing.detector': 'Framing detector',
  'framing.model': 'Framing models',
  'framing.reference-corpus': 'Reference corpus',
  'framing.language-gate': 'Language support',
  'provenance.c2pa': 'Content Credentials',
  'provenance.exif': 'Image metadata',
  'provenance.phash': 'Image matching',
  'provenance.publisher': 'Publisher records',
  'provenance.hidden-text': 'Hidden text scan',
  'provenance.watermark': 'Watermark check',
  'evidence.segmentation': 'Sentence splitting',
  'evidence.checkworthiness': 'Claim selection',
  'evidence.decontextualization': 'Claim rewriting',
  'evidence.question-decomposition': 'Question decomposition',
  'evidence.retrieval': 'Search',
  'evidence.fetch': 'Document fetching',
  'evidence.extraction': 'Document extraction',
  'evidence.dedup': 'Deduplication',
  'evidence.rerank': 'Reranking',
  'evidence.stance': 'Stance classification',
  'evidence.quote-verification': 'Quote verification',
  'evidence.claimreview': 'Published fact-checks',
  'evidence.temporal': 'Date checks',
};

/** Shown once per session under the header. The first thing a hostile reader should see. */
export const WILL_NOT_TELL_YOU = [
  'whether something is true',
  'whether text was written by AI',
  'whether an author is biased',
  'whether an image is real',
];
