# TruthLens — plan

A browser extension that surfaces provenance, counter-evidence, and rhetorical framing for the text and images on the page you're reading.

It does not tell you whether something is true, whether text was written by AI, whether an author is biased, or whether an image is real. Those are the four questions people most want a tool like this to answer, and they are the four it refuses. What it does instead is show you where content came from, what other documents say, and how the prose is constructed — each with the spans that triggered it and each independently failable.

## Reading order

| Document                                      | What it settles                                                                                |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `packages/shared/schema/analysis.schema.json` | The shape of every result. Source of truth; Zod and Pydantic are generated from it.            |
| `docs/EVIDENCE-STATES.md`                     | How `Claim.state` is assigned. Deterministic rules, no model. The thing to disagree with.      |
| `docs/ARCHITECTURE.md`                        | Packages, processes, budgets, model set, provider boundary.                                    |
| `docs/THREAT-MODEL.md`                        | Four adversaries, starting with the operator of this tool.                                     |
| `docs/DETECTORS.md`                           | Each framing detector, what a finding does not mean, and its known failure modes.              |
| `DECISIONS.md`                                | 18 ADRs, one amended in Phase 1. The ones with an argument against are the ones worth reading. |
| `DEVIATIONS.md`                               | 21 places this differs from the brief, with reasons. One of them is withdrawn.                 |

## Design commitments

These are the load-bearing ones. The full prohibition list is §1 of the brief and is reproduced in `CONTRIBUTING.md` at Phase 7.

**No aggregate score.** Three panels, never combined, never averaged, never reduced to a badge. Enforced structurally: no code path reads two panels.

**No authorship classifier.** Peer-reviewed evaluation of 14 detection tools found none reaching 80% accuracy; a Stanford study found seven common detectors misclassified 61% of TOEFL essays by non-native English writers, unanimously on roughly 20% of them. We build a stylometric _description_ — off by default, hidden below 300 words, behind a disclosure carrying our own measured false-positive rate. Not a classifier. Any statistical text signal exceeding 5% FPR on the non-native-English subset does not ship enabled.

**No fabricated citations.** Every source was fetched during this request, has a resolvable URL, and carries a quote verified as an exact substring of the fetched document under ADR-008's normalisation. Runtime assertion, not a prompt instruction. Failure rate must be 0 on the full eval run — not low.

**Evidence is retrieved, never generated.** No LLM assigns stance, assigns `Claim.state`, or produces a fact. Its whole job is extraction, decontextualisation, question decomposition, query generation, and neutral summary of passages it was handed.

**Retrieve against the framing.** Every claim gets claim-directed, negation-directed, neutral, and primary-source-site query sets. `Source.queryKind` records which one found each document.

**Absence means nothing.** Missing manifests, missing EXIF, missing evidence — rendered as _no information available_, in neutral type, never in a warning colour.

**No telemetry, no face search, no political-axis labels, no paywall circumvention, no silent network calls.** Absent, not opt-out.

## Phases

Each gate is demonstrated by running things and showing output, not asserted. Work stops at every gate for approval.

### Phase 0 — Design · complete

`PLAN.md`, `docs/ARCHITECTURE.md`, `docs/THREAT-MODEL.md`, `docs/EVIDENCE-STATES.md`, `DECISIONS.md`, `DEVIATIONS.md`, and the JSON Schema. Zero implementation code.

**Gate:** the schema and the evidence-state rules can be read and disagreed with concretely.

### Phase 1 — Skeleton · complete

Monorepo with pnpm workspaces. Both apps boot. Schema codegen wired both ways with drift detection. CI green on lint, typecheck, unit, build, and bundle size. Docker Compose up. Selection → side panel → stubbed result renders end to end, with the stub confined to a named fixture module.

Also settled here, because they are architectural: inference in the side panel page (ADR-003), bundled models (ADR-002), and the `platform/` seam (ADR-007). Chrome Web Store's current remote-code policy is re-verified before the manifest is finalised.

**Gate:** `pnpm i && pnpm dev` works from a clean clone on a machine with no API keys.

### Phase 2 — Framing · complete

The panel that works without caveats, so it ships first and carries the demo. Fully local: no network, no key, no LLM.

Eight detectors, each returning findings with anchors and no document score: hedging/boosting (Hyland's taxonomy, dependency-disambiguated), loaded language (SemEval-2020 Task 11 names verbatim), attribution quality, agency deletion, quantifier vagueness, entity treatment, emotional appeal, and stylometric description. Span highlighting via the overlay. Reference corpus and its derivation script. A `PROVENANCE.md` per lexicon, CI failing without one. Lexical fallback for every detector. Language gating — non-English renders as unsupported rather than running English detectors on it.

**Gate: met.** Three fixture articles with hand-labelled features analysed on both paths; 111 tests green across the workspace, including a check that every `docsAnchor` a finding emits resolves to a real section of `docs/DETECTORS.md`. No detector opens a socket, so "network disabled" is structural rather than tested by unplugging something. Measured on 1,841 words (Apple silicon, Node 24): model load 62 ms once per context, tagged path p95 **97 ms**, lexical path p95 **35 ms** — against budgets of 1,200 ms and 200 ms. The budget is asserted in `packages/core/src/framing/perf.test.ts` at the budget, not at the measured time, so the test catches an accidental quadratic without failing on slower hardware.

Highlighting landed as the CSS Custom Highlight API rather than an overlay layer: it paints ranges without touching the node tree, which is what ADR-016 was protecting. Clicking a finding marks its spans in the page; the only write to the document is a single `<style>` element.

### Phase 3 — Evidence

The full §7 pipeline. **The quote-verification test is written before its implementation.**

Segment → check-worthiness → decontextualise → question decomposition → four-way query planning → ClaimReview lookup → fetch and extract → three-level dedup → syndication tracing → rerank → NLI stance → quote verification → temporal validation → rule-based state assignment.

**Gate:** run on 50 AVeriTeC claims; report retrieval precision, stance accuracy, and quote-verification failures (must be 0); demonstrate that negation-directed retrieval surfaces contradicting sources a claim-only query missed.

### Phase 4 — Provenance

C2PA via `@contentauth/c2pa-web`, including remote manifests and both validity and trust axes. Watermark checks where a public API exists, and an honest _unsupported_ where none does. EXIF via `exifr`, GPS behind a click. pHash and dHash with a local IndexedDB sighting store. Reverse-search deep links, no API, no upload without a click, no face-search engine. Publisher provenance via RDAP, Wikidata ownership, Wayback first snapshot and stealth-edit diffing. Hidden-text detection feeding both Panel A and the sanitiser.

**Gate:** correctly classify the manifest fixture set including stripped and recompressed variants; show the absence-disclaimer copy in situ.

### Phase 5 — Adversarial hardening

Full §9. Sanitisation, delimited data blocks with per-request random delimiters, schema-constrained output everywhere, no capability escalation from page content, MV3 hardening.

**Gate:** 100% canary pass, demonstrated by running the suite; one injection attempt neutralised end to end in the UI.

### Phase 6 — Calibration

`packages/eval` in full. **No confidence number appears anywhere in the UI until this lands.** Reliability diagrams and ECE per displayed number; qualitative bands where ECE exceeds threshold. Subgroup breakdowns for non-native-English, short-form, and lightly-edited-hybrid splits. Variance across seeds.

ADR-009 — the `contradicted`-at-one-source asymmetry — is revisited here against measured precision.

**Gate:** `docs/EVAL-REPORT.md` generated with per-subgroup breakdowns and reliability diagrams; the subgroup FPR policy enforced in code, not just documented.

### Phase 7 — Release

README leading with limitations, `LIMITATIONS.md`, `PRIVACY.md`, `SECURITY.md` with a disclosure process, `CONTRIBUTING.md` with the permanent non-goals, `CODE_OF_CONDUCT.md`, a model card per classifier, issue and PR templates, semantic-release, reproducible signed builds, store listings with per-permission justification, a 30-second demo GIF. Firefox port of `platform/`.

**Gate:** a hostile reviewer reading only the README comes away with an accurate picture of what the tool cannot do.

## Open questions

Carried forward rather than resolved by assumption.

1. **ADR-009** — does `contradicted` at one source survive contact with measured NLI precision? Decided at Phase 6.
2. ~~**ADR-002** — Chrome Web Store's remote-code policy is re-verified in Phase 1.~~ **Resolved, against the original decision.** WASM is code and must be bundled; model weights are data and may be fetched at runtime. The tiering it invalidated is settled in ADR-003's second amendment: one build for everyone, NLI as an opt-in download.
3. ~~**ADR-003** — rule-based NER's recall on `entityTreatment`.~~ **Answered in Phase 2: incomplete, not misleading.** wink's tagger misses the second word of some organisation names (it calls the "Watch" in "Estuary Watch" a verb) and resolves no pronouns, so the epithet lists are partial. They are not wrong — every epithet is anchored to a span that is really there. Both failure modes are named in `docs/DETECTORS.md`. Rule-based NER stays.
4. **Brave Search API terms** for client-side use with a user-supplied key — confirmed in Phase 3 before that retriever is wired.
5. **Opinion-genre baseline** — no permissive corpus exists today. If one appears, ADR-006 and the schema's `genre` enum change together.
