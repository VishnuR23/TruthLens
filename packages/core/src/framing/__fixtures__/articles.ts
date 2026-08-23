/**
 * Three articles with hand-labelled rhetorical features, written for this project.
 *
 * Invented throughout: every organisation, person, place, and domain. A project whose purpose
 * is to slow down accusations should not ship test data that says something unflattering about
 * a real person, and a fixture article is exactly the kind of thing that gets screenshotted
 * out of context.
 *
 * Each carries the features it was written to contain. The tests assert those are found; they
 * do not assert that nothing else is, because a detector finding something true that the
 * author of the fixture did not think of is not a failure.
 */

export interface FixtureArticle {
  readonly id: string;
  readonly description: string;
  readonly text: string;
  readonly expects: {
    /** Detectors that must return at least one finding. */
    readonly detectors: readonly string[];
    /** Exact spans that must appear in some finding's anchors. */
    readonly spans: readonly string[];
    /** Detectors that must return nothing. */
    readonly absent?: readonly string[];
    /** Technique labels that must not appear, where the detector itself may still fire. */
    readonly absentTechniques?: readonly string[];
  };
}

/** Plain wire copy. Attributed, quantified, active. The control. */
const PLAIN: FixtureArticle = {
  id: 'plain-report',
  description: 'Attributed, quantified, agentive reporting with little rhetorical marking.',
  text: `Northport Harbour Authority approved a maintenance dredging programme on Monday.

The authority said the programme will remove 240,000 cubic metres of sediment from the navigation channel over three years, at a cost of 18 million pounds. Dr Ama Boateng, a marine ecologist at Coastwater Institute, said the seagrass beds south of the channel recovered within four years after the 2011 programme.

The authority received 312 objections during its eight-week consultation. Its board rejected 297 of them and upheld 15, according to the decision notice published on Monday.

Councillor Ines Duarte, who chairs the port committee, voted in favour. "We looked at the survey data and we accepted it," she said. Estuary Watch, a campaign group with 400 members, said it would seek a judicial review.`,
  expects: {
    // Nothing here is attributed to anybody a reader could not look up, so the attribution
    // detector — which reports unnamed attributions — correctly has nothing to say.
    detectors: [],
    spans: [],
    absent: ['quantifier-vagueness'],
    // Every action in this text names the person or body that took it. The detector still
    // reports nominalisations ("consultation", "decision"), which are genuinely present and
    // are a different observation.
    absentTechniques: ['agentless passive'],
  },
};

/** The same events, written to obscure. Every feature here is deliberate. */
const OBSCURED: FixtureArticle = {
  id: 'obscured-report',
  description:
    'Unnamed attribution, vague quantifiers, agentless passives, and hedged modality throughout.',
  text: `A controversial dredging scheme was approved this week, despite widespread concern.

It is understood that the programme may remove a significant quantity of sediment from the estuary, although the exact figure has not been confirmed. Experts say the seagrass beds are unlikely to recover. Critics argue that the decision was rushed.

A number of residents submitted objections during the consultation. Those objections were dismissed ahead of the vote. Mistakes were made in the earlier assessment, and the shortcomings were acknowledged, but no explanation was offered.

Sources close to the authority suggest that a growing number of board members had reservations. It is believed that further approvals may follow. Observers say the process should probably be reviewed.`,
  expects: {
    detectors: ['attribution', 'quantifier-vagueness', 'agency-deletion', 'hedging'],
    spans: [
      'It is understood',
      'Experts say',
      'Critics argue',
      'A number of',
      'a growing number',
      'were dismissed',
      'Sources close to',
    ],
  },
};

/** Loaded vocabulary and asymmetric description of two named parties. */
const CHARGED: FixtureArticle = {
  id: 'charged-report',
  description:
    'Propaganda-technique vocabulary, boosters, intensifiers, and asymmetric entity treatment.',
  text: `Northport Harbour Authority has pushed through a devastating dredging scheme in what campaigners called an outrageous betrayal of the estuary.

The long-established Northport Authority, which has served the region since 1897, said the work was necessary. The vocal campaign group Estuary Watch denounced the plan. Estuary Watch has repeatedly opposed every port project in the region.

It is obvious that the consultation was a sham. Everyone knows the outcome was decided months ago, and the science is settled: the beds will never recover. The decision is nothing more than a catastrophic capitulation to shipping interests, and it will be utterly disastrous for an extremely fragile habitat.

The scheme is an unprecedented assault on a protected site. At the end of the day, the authority is entirely to blame.`,
  expects: {
    detectors: ['loaded-language', 'boosting', 'emotional-appeal', 'entity-treatment'],
    spans: [
      'devastating',
      'outrageous',
      'betrayal',
      'catastrophic',
      'unprecedented',
      'the science is settled',
      'At the end of the day',
      'entirely to blame',
      'utterly',
      'extremely',
    ],
  },
};

export const FIXTURE_ARTICLES: readonly FixtureArticle[] = [PLAIN, OBSCURED, CHARGED];

/** A non-English article, to check that the language gate refuses rather than approximates. */
export const NON_ENGLISH_ARTICLE = `L'autorité portuaire de Northport a approuvé lundi un programme de dragage d'entretien. L'autorité a déclaré que le programme retirerait 240 000 mètres cubes de sédiments du chenal de navigation sur trois ans. Les groupes de campagne ont déclaré qu'ils demanderaient un contrôle judiciaire de la décision.`;
