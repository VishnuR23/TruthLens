import type { Analysis } from '../generated/analysis.zod.js';

/**
 * A complete Analysis, used by the conformance test and rendered by the extension until the
 * real pipeline lands. It is the only stubbed result in the project and it lives here, in a
 * module named for what it is, so that nothing can mistake it for pipeline output.
 *
 * Every organisation, person, and domain below is invented, and every URL is under a
 * reserved example domain. A tool whose whole purpose is to slow down accusations should not
 * ship demo data that says something unflattering about a real person.
 *
 * The states are chosen to be the awkward ones rather than the flattering ones: a claim with
 * no evidence at all, a source the stance model never rated, a manifest that is absent, and
 * three degradations. Those are most of the real-world states, and a demo that hides them is
 * a demo of a different product.
 */
export const sampleAnalysis: Analysis = {
  id: '0198e2c4-1b30-7a41-9f2e-5c8d0a3b7e61',
  createdAt: '2026-08-01T09:14:22.000Z',
  engineVersion: '0.1.0',

  target: {
    kind: 'selection',
    url: 'https://daily-ledger.example/2026/07/harbour-authority-dredging',
    title: 'Harbour authority approves dredging despite objections',
    publishedAt: '2026-07-28T06:00:00.000Z',
    language: 'en',
    capturedAt: '2026-08-01T09:14:19.000Z',
    contentHash: '9f2b1c0d7e4a58836b1f0c2d9e7a4b53c81d6f0a2e934b7c5d18a0f6e3b29c4d',
    wordCount: 412,
    anchor: {
      quote: {
        exact:
          'The authority said the dredging would remove 240,000 cubic metres of sediment, and critics argue the seagrass beds will not recover.',
        prefix: 'in a decision published on Monday. ',
        suffix: ' A spokesperson declined to comment on',
      },
      position: { start: 1284, end: 1416 },
    },
  },

  provenance: {
    publisher: {
      domain: 'daily-ledger.example',
      rdapRegistered: '2011-03-14T00:00:00.000Z',
      wikidataEntity: 'Q000000',
      ownedBy: [{ name: 'Ledger Media Group', wikidataId: 'Q000001' }],
      firstArchived: '2011-09-02T00:00:00.000Z',
      signsMedia: false,
    },
    hiddenText: { found: false, spans: [], techniques: [] },
    reverseSearchLinks: [],
    absenceDisclaimer:
      'No Content Credentials were found on this page. That is the normal case and it means nothing on its own: social platforms, messaging apps, email clients, and screenshots all strip this data. Absence is not a signal.',
  },

  evidence: {
    claims: [
      {
        id: '0198e2c4-1b31-7002-8a4c-1d9e02f5a377',
        anchor: {
          quote: {
            exact: 'the dredging would remove 240,000 cubic metres of sediment',
            prefix: 'The authority said ',
            suffix: ', and critics argue the seagrass',
          },
          position: { start: 1303, end: 1360 },
        },
        asWritten: 'the dredging would remove 240,000 cubic metres of sediment',
        decontextualized:
          'The Northport Harbour Authority stated in its July 2026 decision that the approved dredging programme would remove 240,000 cubic metres of sediment.',
        checkworthiness: 0.81,
        questions: [
          'What volume of sediment does the Northport Harbour Authority say the 2026 dredging programme will remove?',
          'Does the published decision document state a figure?',
          'Has the figure changed between the consultation draft and the final decision?',
        ],
        sources: [
          {
            url: 'https://northport-authority.example/decisions/2026-07-dredging.pdf',
            canonicalUrl: 'https://northport-authority.example/decisions/2026-07-dredging.pdf',
            title: 'Decision notice: maintenance dredging programme 2026–2029',
            publisher: 'Northport Harbour Authority',
            ownerEntity: 'Q000002',
            publishedAt: '2026-07-27T00:00:00.000Z',
            retrievedAt: '2026-08-01T09:14:26.000Z',
            stance: 'supports',
            stanceConfidence: 0.94,
            quote: 'a total of 240,000 cubic metres of accumulated sediment',
            quoteAnchor: { start: 18422, end: 18477 },
            quoteVerified: true,
            isPrimary: true,
            paywalled: false,
            retriever: 'brave',
            queryKind: 'primary-source-site',
          },
          {
            url: 'https://coastal-observer.example/northport-dredging-approved',
            canonicalUrl: 'https://coastal-observer.example/northport-dredging-approved',
            title: 'Northport dredging gets green light',
            publisher: 'Coastal Observer',
            ownerEntity: 'Q000003',
            publishedAt: '2026-07-28T11:20:00.000Z',
            retrievedAt: '2026-08-01T09:14:27.000Z',
            stance: 'supports',
            stanceConfidence: 0.88,
            quote: 'removing 240,000 cubic metres over three years',
            quoteAnchor: { start: 1907, end: 1952 },
            quoteVerified: true,
            isPrimary: false,
            paywalled: false,
            retriever: 'brave',
            queryKind: 'claim-directed',
          },
          {
            url: 'https://estuary-watch.example/blog/what-the-numbers-leave-out',
            canonicalUrl: 'https://estuary-watch.example/blog/what-the-numbers-leave-out',
            title: 'What the dredging numbers leave out',
            publisher: 'Estuary Watch',
            ownerEntity: 'Q000004',
            publishedAt: '2026-07-30T08:00:00.000Z',
            retrievedAt: '2026-08-01T09:14:29.000Z',
            stance: 'unrated',
            quote: 'the headline volume figure covers only the navigation channel',
            quoteAnchor: { start: 640, end: 700 },
            quoteVerified: true,
            isPrimary: false,
            paywalled: false,
            retriever: 'brave',
            queryKind: 'negation-directed',
          },
        ],
        independentOwners: 2,
        state: 'corroborated-multi-source',
        stateRule: 'R6',
        existingFactChecks: [],
      },
      {
        id: '0198e2c4-1b32-7b18-9d03-6ea1c4507f92',
        anchor: {
          quote: {
            exact: 'critics argue the seagrass beds will not recover',
            prefix: 'cubic metres of sediment, and ',
            suffix: '. A spokesperson declined',
          },
          position: { start: 1366, end: 1413 },
        },
        asWritten: 'critics argue the seagrass beds will not recover',
        decontextualized:
          'Unnamed critics of the Northport dredging programme assert that the seagrass beds in the estuary will not recover after dredging.',
        checkworthiness: 0.34,
        questions: [
          'Which named individuals or organisations have said the seagrass beds will not recover?',
          'Is there a published assessment of seagrass recovery for this estuary?',
        ],
        sources: [],
        independentOwners: 0,
        state: 'not-verifiable-by-retrieval',
        stateRule: 'R1',
        existingFactChecks: [],
      },
    ],
    skipped: [
      {
        anchor: {
          quote: {
            exact: 'The decision is a disaster for the estuary.',
            prefix: 'campaigners said. ',
            suffix: ' Council leaders welcomed',
          },
        },
        reason: 'value-judgment',
      },
      {
        anchor: {
          quote: {
            exact: 'Traffic through the port is expected to double by 2031.',
            prefix: 'welcomed the ruling. ',
            suffix: ' The authority has',
          },
        },
        reason: 'prediction',
      },
    ],
  },

  framing: {
    language: { detected: 'en', supported: true },
    findings: [
      {
        id: '0198e2c4-1b33-7c22-8f71-90b2d3e4a105',
        detector: 'attribution',
        technique: 'unnamed attribution',
        anchors: [
          {
            quote: {
              exact: 'critics argue',
              prefix: 'cubic metres of sediment, and ',
              suffix: ' the seagrass beds will not',
            },
            position: { start: 1366, end: 1379 },
          },
        ],
        explanation:
          'The objection is attributed to "critics" without naming anyone, so a reader cannot check who holds this view or what standing they have.',
        docsAnchor: 'detectors#attribution-quality',
        implementation: 'lexical',
      },
      {
        id: '0198e2c4-1b34-7d09-b2a8-3e5c917f04d6',
        detector: 'quantifier-vagueness',
        technique: 'vague quantifier',
        anchors: [
          {
            quote: {
              exact: 'A number of residents',
              prefix: 'the consultation. ',
              suffix: ' submitted objections during',
            },
            position: { start: 2044, end: 2065 },
          },
        ],
        explanation:
          '"A number of" gives no magnitude. The sentence would read the same whether three people or three thousand objected.',
        docsAnchor: 'detectors#quantifier-vagueness',
        implementation: 'lexical',
      },
      {
        id: '0198e2c4-1b35-7e44-a017-c82b6d3901ef',
        detector: 'agency-deletion',
        technique: 'agentless passive',
        anchors: [
          {
            quote: {
              exact: 'objections were dismissed',
              prefix: 'consultation, but those ',
              suffix: ' ahead of the vote.',
            },
            position: { start: 2210, end: 2235 },
          },
        ],
        explanation:
          'The sentence records that objections were dismissed without saying who dismissed them.',
        docsAnchor: 'detectors#agency-deletion',
        implementation: 'lexical',
      },
    ],
    distributions: {
      hedgingDensity: {
        value: 7.3,
        percentile: 41,
        unit: 'cues per 1000 words',
        corpusMedian: 8.1,
      },
      intensifierDensity: {
        value: 4.9,
        percentile: 68,
        unit: 'cues per 1000 words',
        corpusMedian: 3.4,
      },
      namedAttributionRatio: {
        value: 0.4,
        percentile: 12,
        unit: 'named of all attributions',
        corpusMedian: 0.71,
      },
      sentenceLengthVariance: {
        value: 61.2,
        percentile: 55,
        unit: 'words squared',
        corpusMedian: 58.0,
      },
      emotionalValenceRange: {
        value: 0.94,
        percentile: 73,
        unit: 'valence span',
        corpusMedian: 0.66,
      },
    },
    sentimentTrajectory: [
      {
        anchor: {
          quote: {
            exact: 'The authority approved the programme on Monday.',
            prefix: '',
            suffix: ' Campaigners',
          },
        },
        valence: 0.05,
      },
      {
        anchor: {
          quote: {
            exact: 'The decision is a disaster for the estuary.',
            prefix: 'campaigners said. ',
            suffix: ' Council',
          },
        },
        valence: -0.72,
      },
      {
        anchor: {
          quote: {
            exact: 'Council leaders welcomed the ruling.',
            prefix: 'for the estuary. ',
            suffix: ' Traffic through',
          },
        },
        valence: 0.48,
      },
    ],
    entityTreatment: [
      {
        entity: 'Northport Harbour Authority',
        epithets: [
          {
            text: 'long-established',
            anchor: {
              quote: {
                exact: 'long-established',
                prefix: 'The ',
                suffix: ' harbour authority said',
              },
            },
            relation: 'adjective',
          },
        ],
        mentions: 6,
        valence: 0.21,
      },
      {
        entity: 'Estuary Watch',
        epithets: [
          {
            text: 'vocal',
            anchor: {
              quote: {
                exact: 'vocal',
                prefix: 'the ',
                suffix: ' campaign group Estuary Watch',
              },
            },
            relation: 'adjective',
          },
          {
            text: 'has repeatedly opposed',
            anchor: {
              quote: {
                exact: 'has repeatedly opposed',
                prefix: 'the group ',
                suffix: ' port expansion',
              },
            },
            relation: 'verb',
          },
        ],
        mentions: 4,
        valence: -0.33,
      },
    ],
    referenceCorpus: {
      id: 'truthlens-news-v1',
      version: '1.0.0',
      genre: 'news',
      displayName: 'Wikinews + public-domain newswire, 2019–2025',
      documentCount: 48211,
    },
  },

  degradations: [
    {
      component: 'evidence.stance',
      detail: 'estuary-watch.example',
      reason: 'model-unavailable',
      userMessage:
        'One source was retrieved but not classified, because the stance model is not installed. It is listed below without a position and does not count toward the summary of this claim.',
      affectedCount: 1,
    },
    {
      component: 'provenance.c2pa',
      reason: 'not-configured',
      userMessage:
        'No image was selected, so no Content Credentials were checked. Select an image to check its provenance.',
    },
    {
      component: 'framing.model',
      reason: 'model-unavailable',
      userMessage:
        'Framing ran on the rule-based path because the language models are still loading. Findings are coarser than usual and some will be missed.',
    },
  ],

  reproducibility: {
    mode: 'local-byok',
    components: [
      { kind: 'rule-pack', id: 'framing/lexical', version: '0.1.0' },
      { kind: 'reference-corpus', id: 'truthlens-news-v1', version: '1.0.0' },
    ],
  },
};
