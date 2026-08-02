# Evidence states

How `Claim.state` is assigned.

No model participates in this decision. The stance classifier labels individual passages; these rules turn those labels into a state. The rules are deterministic, ordered, and first-match-wins, and every claim card records which rule fired in `Claim.stateRule` so a reader can check our working.

This file is the thing to disagree with. If you think a rule is wrong, the rule number gives you something specific to argue about.

---

## 1. What counts

Not every retrieved document participates. A source is **counted** only if all of the following hold:

| Condition                                       | Why                                                                                                                                                                                                       |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stance` is `supports` or `contradicts`         | `contextualizes` and `unrelated` are displayed but carry no vote. `unrated` means the stance model did not run — an unclassified passage cannot vote (ADR-004).                                           |
| `stanceConfidence >= τ_stance`                  | Below threshold the model is guessing. τ_stance is **0.75** until calibration lands, then set from the reliability diagram in `docs/EVAL-REPORT.md` at the point where the model is calibrated (ADR-018). |
| The quote passed verification                   | Unverified quotes never reach a `Source` object at all (ADR-008). This condition is structural, listed here for completeness.                                                                             |
| The source is the root of its syndication chain | See §2.                                                                                                                                                                                                   |

Everything else is shown to the reader and excluded from the arithmetic. The card states how many retrieved documents were displayed but not counted, and why. A claim where nine of ten sources were uncounted is a materially different situation from a claim with one source, and the reader must be able to see the difference.

## 2. Owners, not URLs

Corroboration is counted in **distinct owning entities**, never in URLs or publishers.

Collapse happens in three passes, in order:

1. **Canonical URL.** `canonicalUrl` equality, after stripping tracking parameters and fragment.
2. **Near-duplicate content.** SimHash over word shingles, below the distance threshold in `packages/core/src/dedup/config.ts`. Catches the same wire copy at different URLs.
3. **Owning entity.** Resolve `publisher` to a Wikidata entity, then walk `owned by` (P127) and `parent organization` (P749) to a root. Twelve outlets owned by one group collapse to one owner.

Then **syndication collapse**: where `derivedFrom` links a chain, only the root counts. A story and its twenty rewrites are one source. Rewrites remain visible on the card, grouped under the root, so the reader can see the spread without it being mistaken for independent confirmation.

Let:

- **S** = distinct owners among counted sources with `stance = supports`
- **C** = distinct owners among counted sources with `stance = contradicts`
- **D** = number of documents successfully fetched and extracted across all query sets

`Claim.independentOwners` is reported as `S + C`.

## 3. The rules

Evaluated in order. First match wins.

| #      | Condition                                                                                                                                                                                                  | State                         |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| **R1** | The claim was marked non-retrievable at decontextualisation — it concerns private conversation, internal mental states, counterfactuals, or is otherwise not the kind of proposition a document can settle | `not-verifiable-by-retrieval` |
| **R2** | `D = 0` — every query set returned nothing, or everything returned failed to fetch                                                                                                                         | `no-evidence-found`           |
| **R3** | `D > 0` and `S = 0` and `C = 0` — documents were read, none of them addressed the claim                                                                                                                    | `not-verifiable-by-retrieval` |
| **R4** | `C >= 1` and `S = 0`                                                                                                                                                                                       | `contradicted`                |
| **R5** | `S >= 1` and `C >= 1`                                                                                                                                                                                      | `contested`                   |
| **R6** | `S >= 2` and `C = 0`                                                                                                                                                                                       | `corroborated-multi-source`   |
| **R7** | `S = 1` and `C = 0`                                                                                                                                                                                        | `corroborated-single-source`  |

R1–R7 are exhaustive over the input space. There is no default branch, and the absence of one is asserted in the rule engine's tests.

### R2 versus R3

These look similar and mean opposite things. R2 says _we found nothing to read_. R3 says _we read things and none of them were about this_. R3 is the more common and more interesting outcome, and it is the honest answer for most non-trivial claims. Neither state implies the claim is false. The UI copy for both begins with that sentence.

### Why R4 fires at C = 1

A single contradicting source flips the state, while a single supporting source only reaches `corroborated-single-source`. This asymmetry is deliberate and is the rule most likely to be wrong.

The argument for it: a document that contradicts a claim establishes that the claim is disputed, which is a fact about the world that one document can settle. A document that agrees with a claim establishes only that two texts agree, which is much weaker — agreement is the default state of a syndicated media ecosystem, and our own retrieval is biased toward finding it (§2.4 of the brief exists because of this).

The argument against it: `contradicted` is the harshest-sounding label in the vocabulary, and one mislabelled passage from one NLI model can produce it. That is exactly the failure mode this project is supposed to design against.

The mitigations, all of which are enforced in the UI rather than the rule:

- `independentOwners = 1` always renders the single-owner banner, whichever direction the source points.
- A `contradicted` card with one counted source shows the source inline, unexpanded, immediately below the state — the reader cannot see the label without seeing what produced it.
- The state label is written as _"a source we found contradicts this"_, not _"false"_. No string in this project maps a state to a truth value.

**Revisit this at Phase 6.** If the eval shows the stance classifier's `contradicts` precision is materially below its `supports` precision, R4 should require `C >= 2` or a primary source, and this file should be updated with the measured numbers. Recorded as an open question in `DECISIONS.md` ADR-009.

### Existing fact-checks do not affect state

`Claim.existingFactChecks` renders above everything else on the card, because published human fact-checking work outranks anything we derive. It never changes `Claim.state`.

Two reasons. First, a fact-checker's verdict vocabulary is theirs — "mostly false", "missing context", "pants on fire" — and mapping it onto ours would be an interpretation we are not entitled to make; we display their `textualRating` verbatim instead. Second, laundering a third party's verdict into our state machine would make our state mean two different things depending on invisible upstream availability. (ADR-010)

If a fact-check exists and our own retrieval lands on `no-evidence-found`, the card shows both, in that order, without reconciliation. That is not a bug — it is the accurate description of what happened.

## 4. Temporal flags

`temporalFlag` is orthogonal. It never changes `state`; it is rendered next to it.

| Flag                       | Condition                                                                                                                                                                                                                         |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `evidence-postdates-claim` | Every counted source has `publishedAt` after the target's `publishedAt`. The evidence may be describing the claim's own circulation rather than the underlying fact.                                                              |
| `claim-references-future`  | The decontextualised claim's principal event is after `createdAt`. No amount of retrieval settles a prediction.                                                                                                                   |
| `stale-evidence`           | The claim is of a volatile type (prices, office-holders, counts, records, ongoing legal proceedings) and the newest counted source is older than that type's staleness window, listed in `packages/core/src/temporal/windows.ts`. |

A claim can carry no flag or exactly one; where more than one condition holds, the order above is the precedence.

## 5. Worked examples

Written before the implementation, and checked in as fixtures in `packages/core/src/evidence/__fixtures__/states/`. The rule engine's tests are these tables.

**A.** Four sources support; three resolve to one owner (a wire story and two rewrites), the fourth is an independent outlet. No contradictions.
→ S = 2, C = 0 → **R6 `corroborated-multi-source`**, `independentOwners = 2`. The card shows four sources grouped under two owners.

**B.** Same, but the fourth source is also owned by the group.
→ S = 1, C = 0 → **R7 `corroborated-single-source`**, single-owner banner.

**C.** A regulator filing contradicts; six news stories support, all independently owned.
→ S = 6, C = 1 → **R5 `contested`**. The filing is marked `isPrimary` and sorts first. The state does not encode that a primary source outweighs six secondary ones — the card shows it and the reader decides.

**D.** Twelve documents retrieved and read; all discuss the topic, none address the specific proposition.
→ D = 12, S = 0, C = 0 → **R3 `not-verifiable-by-retrieval`**. Twelve sources are listed as `contextualizes`, and the copy says we read them and none settled the question.

**E.** Retrieval succeeded, stance model was declined by the user, so every source is `unrated`.
→ No source is counted. D > 0, S = 0, C = 0 → **R3**, plus a `Degradation` with `component: evidence.stance`, `reason: model-unavailable`. The sources are still listed and still clickable. The card says stance was not classified, rather than implying nothing was found.

**F.** "The minister said she was privately opposed to the bill."
→ **R1 `not-verifiable-by-retrieval`** at decontextualisation. Retrieval never runs. No cost is incurred, and the card explains why rather than showing an empty result.

## 6. What no state means

None of these six states is a truth value. Specifically:

- `contradicted` does not mean false. It means at least one document we found disagrees.
- `corroborated-multi-source` does not mean true. Independent outlets can be independently wrong, and often are, early in a story.
- `no-evidence-found` does not mean unfounded. It very often means our retrievers are bad at this topic, the relevant sources are paywalled, or the claim is recent.
- `not-verifiable-by-retrieval` is not a failure. For a large fraction of the claims worth arguing about, it is the correct and complete answer.

This paragraph, in approximately this wording, appears in the panel itself — not only in this file.
