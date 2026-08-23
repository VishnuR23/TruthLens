# Detectors

Every finding the framing panel produces links here, to the section for the detector that
produced it. If you followed a link from the panel and landed on a section that does not
explain what you saw, that is a bug — please open an issue.

## What these are and are not

These detectors read **words and grammar**. They do not read meaning, intent, or truth.

A detector firing means: _this text contains the linguistic pattern named below._ It does not
mean the writer was being manipulative, that the claim is false, or that the article is biased.
Careful writing hedges. Honest reporting attributes to unnamed sources when naming them would
get someone hurt. Real events are devastating. Every pattern here has legitimate uses, and the
common case is that the use in front of you is one of them.

Nothing in this file is combined into a score. There is no score. See
[DECISIONS.md](../DECISIONS.md), ADR-001.

## Two paths, and why findings say which one they came from

Every finding carries `implementation: 'model' | 'lexical'`.

- **`model`** — a part-of-speech tagger ([wink-eng-lite-web-model](https://winkjs.org), MIT) ran
  over the text. Detectors can tell a verb from a noun.
- **`lexical`** — the tagger was unavailable. Only cue matching ran.

On the lexical path, three detectors are switched off entirely rather than guessed at:
agency deletion, entity treatment, and the grammar-dependent half of hedging. An undercount
that says it is an undercount is honest in a way that a guess is not. The panel shows a
"did not run" note whenever this happens.

## Baselines

Density figures are placed on a percentile curve built from English Wikinews articles
(CC BY 2.5, derived statistics only — see ADR-006). That baseline is **news prose**. Academic
writing hedges far more; a press release boosts far more. A high percentile against a news
baseline means "unusual for a news article", not "unusual for writing".

The corpus id, version, genre, and document count travel with every figure, in the panel and
in the export.

## Language

English only. `franc-min` detects the language and the panel refuses to run on anything else,
because English cue lists applied to another language produce findings that look real and are
not. Selections under 12 words are treated as English rather than refused — an eight-word
selection is not evidence of another language.

---

# Hedging and boosting

**Anchor:** `detectors#hedging-and-boosting` · **Needs the tagger:** partly

Hedges weaken a writer's commitment to a claim ("may", "appears to", "roughly"). Boosters
strengthen it ("clearly", "undoubtedly", "the fact that"). The categories are
Hyland's (2005) metadiscourse taxonomy; the cue lists and their provenance are in
[`packages/lexicons/src/hedging`](../packages/lexicons/src/hedging) and
[`packages/lexicons/src/boosting`](../packages/lexicons/src/boosting).

**The hard part is not finding "may".** It is deciding whether _this_ "may" is epistemic:

- "The dredging **may** remove more sediment than the survey suggested" — hedges a claim.
- "Residents **may** apply for compensation until Friday" — grants permission.

On the tagged path, an ambiguous modal is admitted unless the verb it governs is one of a
short list of permission-and-obligation verbs (_apply_, _register_, _appeal_, _submit_, …).
Requiring positive evidence of the epistemic reading sounds more careful and works worse: it
needs the subject, and the lite tagger frequently does not give a usable one. On the lexical
path, ambiguous cues are dropped.

**Known failure modes**

- Over-fires on genuine permission constructions built from verbs not on the deontic list.
- Quoted speech is not excluded. A hedge inside a quotation is the speaker's, not the writer's,
  and the detector cannot tell the difference.
- Legal and scientific writing hedge as a matter of professional norm. Against a news baseline
  they will read as extreme, and that comparison is not meaningful.

# Attribution quality

**Anchor:** `detectors#attribution-quality` · **Needs the tagger:** no

Reports attributions to sources a reader cannot look up: "experts say", "sources close to the
authority", "it is understood", "critics argue". It also computes the **named attribution
ratio** — named sources as a share of all attributions — and places it on the corpus curve.

**Unnamed attribution is not a flaw.** Source protection is a core journalistic practice, and
the alternative is often that the story does not get published. What the panel shows is the
_proportion_, so a reader can see when a piece rests almost entirely on sources they cannot
weigh.

**Known failure modes**

- An attribution named earlier in the article and shortened later ("the authority said") reads
  as unnamed if the naming sentence is outside your selection. Select more text.
- The cue list is finite. Novel attribution phrasings are missed.
- Ratio, not judgement: a single well-chosen unnamed source is not worse than four named ones.

# Agency deletion

**Anchor:** `detectors#agency-deletion` · **Needs the tagger:** yes

Two patterns that remove the actor from a sentence:

- **Agentless passive** — "Mistakes were made", "the objections were dismissed". Somebody made
  them; somebody dismissed them; the sentence does not say who.
- **Nominalisation** — an action turned into a noun: "the consultation", "the decision", "the
  dismissal". Same effect, different grammar.

A passive **with** an agent ("the objections were dismissed _by the board_") is not reported.
That sentence names its actor; the passive is a matter of style.

This detector does not run at all without the tagger. An agentless passive cannot be told from
an ordinary one by cue matching, and reporting every "was" would be noise.

**Known failure modes**

- Nominalisations are extremely common in ordinary administrative English. Expect several in
  any text about institutions, and expect most of them to be unremarkable.
- The passive is often the right choice — when the actor is unknown, irrelevant, or genuinely
  the less important half of the sentence.
- Tagger errors propagate. The lite model mislabels enough to produce occasional nonsense.

# Quantifier vagueness

**Anchor:** `detectors#quantifier-vagueness` · **Needs the tagger:** no

Quantity words that carry no quantity: "a number of", "a significant proportion", "widespread",
"many", "a growing number". The list follows Quirk et al. (1985); provenance is in
[`packages/lexicons/src/quantifiers`](../packages/lexicons/src/quantifiers).

The point of contrast is a text that says "312 objections" and "240,000 cubic metres".

**Known failure modes**

- The figure is often genuinely unavailable, and "a number of" is then the honest phrasing.
- A vague quantifier immediately followed by the exact figure is still reported.
- Does not distinguish the writer's vagueness from a quoted speaker's.

# Emotional appeal

**Anchor:** `detectors#emotional-appeal` · **Needs the tagger:** no

Two things:

1. **Sentiment trajectory** — a per-sentence valence, from VADER (Apache-2.0), plotted across
   the selection. What it shows is _variation_: whether a text stays level or swings.
2. **Intensifier density** — "utterly", "extremely", "completely", "totally" — against the
   corpus curve.

VADER is a sentiment lexicon with a handful of heuristics. It is not a model of emotion, it
knows nothing about the subject, and a strongly negative sentence about a disaster is a correct
reading of a sentence about a disaster.

**Known failure modes**

- Irony and sarcasm invert the reading. VADER has no defence against either.
- Negation is handled crudely.
- Domain vocabulary skews it: "attack", "crash", "victim", "critical" score negative in a
  finance or medicine story where they are neutral terms of art.
- The "intensity of affective wording" figure is a proxy for arousal, not a measurement of it,
  and is labelled that way in the panel.

# Entity treatment

**Anchor:** `detectors#entity-treatment` · **Needs the tagger:** yes

Lists the descriptive language a text attaches to each name it mentions: adjectives before the
name, role labels, and the verb the name governs. When the article calls one party
"long-established" and another "vocal", both lists are shown, with spans.

**This is the most misusable output in the tool**, and it is built to be hard to misuse:

- It is rendered collapsed by default.
- Entities are ordered by **how often the text mentions them**, never by how it treats them.
  There is no ranking that implies a winner (ADR-014).
- No valence number is displayed. The measured value stays in the export so the measure is
  auditable, and nowhere else.
- Two entities minimum. A single-entity "asymmetry" is not an asymmetry.

Whether a difference in description is warranted is a question about the world, and this tool
has nothing to say about it. A long-established authority may well be long-established.

**Known failure modes**

- No dependency parse. Only adjacent description is found, so the lists are partial — and a
  partial list can look like an asymmetry that a full one would not.
- Names are grouped by the last word of the name, so "Northport Harbour Authority" and a later
  "Northport" become one entity. Distinct organisations sharing a last word merge wrongly.
- Pronouns are not resolved. Everything said about "it" or "they" is invisible here.
- The tagger mislabels the second word of some names (it calls the "Watch" in "Estuary Watch" a
  verb); a title-case rule patches the common case and will not catch all of them.

---

The sections below are the subset of the **SemEval-2020 Task 11** propaganda-technique taxonomy
that has recognisable lexical cues. The names are used verbatim from that task so that findings
are comparable with the published literature. Nine of the eighteen techniques are not
implemented at all — bandwagon, red herring, whataboutism and the rest need discourse-level
reasoning that cue matching cannot do.

**A technique name is a description of a linguistic pattern, not an accusation.** "Appeal to
fear" fires on the vocabulary of an appeal to fear. Articles about frightening things contain
that vocabulary because the thing is frightening.

# Loaded language

**Anchor:** `detectors#loaded-language`

Strongly valenced words standing in for description: _devastating_, _catastrophic_,
_outrageous_, _shameful_, _brutal_, _draconian_. Both the word and its whole sentence are
anchored, so the word is never shown out of context.

_Failure mode:_ many of these are ordinary and correct in reporting on genuinely severe events.

# Name calling or labelling

**Anchor:** `detectors#name-calling-or-labelling`

A label attached to a person or group in place of a description of what they did: _extremist_,
_apologist_, _puppet_, _shill_, _radical_.

_Failure mode:_ some are self-descriptions or established terms of art in their field.

# Exaggeration or minimisation

**Anchor:** `detectors#exaggeration-or-minimisation`

Scale words that inflate or deflate: _unprecedented_, _historic_, _catastrophic collapse_, or
on the other side _merely_, _just a_, _nothing more than_.

_Failure mode:_ some events genuinely are unprecedented, and "merely" is often just a
connective.

# Appeal to fear or prejudice

**Anchor:** `detectors#appeal-to-fear-or-prejudice`

Threat framing: _dangerous_, _threat to_, _invasion_, _flood of_, _under siege_.

_Failure mode:_ the highest-firing category on legitimate reporting about hazards, conflict,
and public health. Treat it as the least informative section on this page.

# Doubt

**Anchor:** `detectors#doubt`

Undermining a source's credibility rather than their claim: _so-called_, _supposed_,
_claims to be_, _self-styled_.

_Failure mode:_ "so-called" is also a neutral way to introduce a term the writer is quoting.

# Flag-waving

**Anchor:** `detectors#flag-waving`

Appeals to group identity as an argument: _our values_, _real Americans_, _the people demand_,
_un-British_.

_Failure mode:_ fires on direct quotation of politicians, where reporting the phrase is the
whole point of the sentence.

# Causal oversimplification

**Anchor:** `detectors#causal-oversimplification`

Single-cause framing of multi-cause events: _the reason is_, _simply because_, _all because of_,
_the root cause is_.

_Failure mode:_ sometimes there really is one cause, and a summary sentence is allowed to say so.

# Thought-terminating cliche

**Anchor:** `detectors#thought-terminating-cliche`

Phrases that close an argument instead of making one: _the science is settled_, _everyone knows_,
_at the end of the day_, _it is what it is_, _end of story_.

_Failure mode:_ these are also ordinary conversational filler, especially inside quotations.

---

## Reporting a bad finding

A false positive here is not a cosmetic problem — the whole tool rests on a reader believing
what the panel says. If a detector fires on something it should not, please open an issue with
the sentence, the finding, and what you expected. See [CONTRIBUTING.md](../CONTRIBUTING.md).
