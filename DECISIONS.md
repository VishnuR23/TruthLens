# Decisions

One ADR per significant choice. Kept current as work proceeds, not written at the end. Format: context, decision, consequences, and — where it applies — the argument against, because the ones with a real argument against them are the ones worth recording.

Status values: **accepted**, **superseded by ADR-nnn**, **open** (decision made, revisit date set).

---

### ADR-001 — Core is transport-agnostic and receives an injected environment

**Status:** accepted · 2026-08-01

`packages/core` knows nothing about DOM, Node, fetch, or which deployment mode it runs in. It receives an `AnalysisEnvironment` with `llm`, `retrievers`, `stance`, `fetcher`, `cache`, `clock`, `budget`.

Every dependency is nullable or empty-able. A user with no key, no models, and no network is a supported configuration, not an error path — core's obligation when a dependency is missing is a correct partial `Analysis` with the right `Degradation`, never a throw.

_Consequence:_ the acceptance test for the boundary is that no test in core needs an HTTP fake. If one does, logic has leaked into the wrong package.

---

### ADR-002 — On-device models are bundled in the extension package, not downloaded at runtime

**Status:** accepted · 2026-08-01

Chrome Web Store rejects MV3 extensions that fetch ONNX or WASM at runtime as remotely hosted code; this is a documented, repeated transformers.js rejection class. Weights and the onnxruntime-web binaries ship inside the package, `env.localModelPath` points at them, and they are declared in `web_accessible_resources`.

This overrides the brief's §5.3 design of lazy loading into the Cache API behind a download-size consent dialog. There is no download to consent to.

_Consequences:_ §10's single bundle budget splits into JS/CSS ≤ 2 MB gzipped and total package ≤ 50 MB (ADR-011). The store build carries the small tier only; the NLI tier is a self-hosted-build and Mode B capability (ADR-003).

_Argument against:_ a 40 MB store package is a real install-friction cost, and self-hosted builds fragment the user base. Accepted because the alternative is not shippable.

_Open item:_ re-verify current Chrome Web Store policy language in Phase 1 before the manifest is finalised, and amend this ADR with what we find.

#### Amendment, 2026-08-01 (Phase 1) — the open item resolved against this decision

Re-verified against Chrome's own documentation rather than against community reports of rejections. The policy draws a line this ADR did not:

> "Remotely hosted code is anything that is executed by the browser that is loaded from someplace other than the extension's own files. Things like JavaScript and WASM. It does not include data or things like JSON or CSS."
> — [Deal with remote hosted code violations](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code)

> "Note that models are not considered remote hosted code." … "Manage the life cycle of your model independently of your extension and your users won't have to download the model with every extension update."
> — [Extensions and AI](https://developer.chrome.com/docs/extensions/ai)

So the correct split is not "bundle everything":

| Artefact                      | Classification | Consequence                                        |
| ----------------------------- | -------------- | -------------------------------------------------- |
| onnxruntime-web `.wasm`       | **code**       | Must be bundled. This is the real rejection cause. |
| ONNX weights (`.onnx`)        | **data**       | May be fetched at runtime and cached.              |
| Tokenisers, configs, lexicons | **data**       | May be fetched at runtime and cached.              |

The transformers.js rejections that prompted this ADR are still real, but the cause was narrower than "fetching models": the library fetches its ORT WASM binaries from a CDN by default, and it is the WASM that is code. Pointing `env.backends.onnx.wasm.wasmPaths` at bundled binaries fixes it without bundling a single weight.

**What this restores.** The brief's §5.3 design — lazy-loaded weights, cached in the Cache API, behind a consent dialog stating the download size — is permitted after all, and Chrome explicitly recommends decoupling model lifecycle from extension updates. The consent dialog is also how §1.8's "no silent network calls" is satisfied for models, so it is required rather than merely allowed.

**What this reopens.** The store/self-hosted tiering in ADR-003 was chosen on the assumption that an 87 MB stance model could not reach store users. It can, as an opt-in download. That is a decision the brief's author made on the strength of my incorrect reading, so it is **reopened rather than silently reversed**, and carried to the Phase 1 gate. ADR-011's package budget stands either way; it simply stops being the binding constraint.

Nothing built in Phase 1 depends on the outcome: Phase 1 ships no models.

---

### ADR-003 — Model set, and where inference runs

**Status:** accepted · 2026-08-01

Sizes measured from the Hugging Face API on 2026-08-01.

| Job              | Choice                                   | Size    | Tier                 |
| ---------------- | ---------------------------------------- | ------- | -------------------- |
| Embeddings       | `Xenova/all-MiniLM-L6-v2` int8           | 23.0 MB | store                |
| POS / dependency | `wink-nlp` + `wink-eng-lite-web-model`   | ~3 MB   | store                |
| Sentiment        | VADER (pure JS)                          | 0       | store                |
| NER              | wink-nlp rules + gazetteer               | 0       | store                |
| NLI / stance     | `Xenova/nli-deberta-v3-xsmall` quantized | 87.2 MB | self-hosted / Mode B |

The brief's `nli-deberta-v3-small` is **161 MB int8** and exceeds the whole budget on its own. `bert-base-NER` at **108.5 MB int8** would consume the entire stance tier; we take rule-based NER instead and accept lower entity-recognition quality in `entityTreatment`.

All ONNX inference runs in the **side panel page**, never the service worker, because WebGPU is unavailable in an MV3 service worker. WASM is the fallback and is the path the p95 budget is measured against.

_Argument against:_ rule-based NER will visibly miss entities in `entityTreatment`, which is one of the more interesting outputs. Revisit if Phase 2 evaluation shows recall is bad enough to make the panel misleading rather than merely incomplete.

#### Amendment, 2026-08-22 (Phase 2) — one build for everyone; NLI becomes an opt-in download

The store/self-hosted tiering above was chosen on the belief that an 87 MB stance model could not reach store users. ADR-002's amendment established that model weights are **data**, not remote-hosted code, so they can. The tiering is therefore replaced:

| Was                                            | Is                                                                      |
| ---------------------------------------------- | ----------------------------------------------------------------------- |
| NLI tier available only in a self-hosted build | One build. NLI offered to every user as an **opt-in download**          |
| Self-hosted users get better stance quality    | Everyone gets the same offer, and the same `unrated` fallback (ADR-004) |

The download is opt-in rather than automatic because it is an 87 MB fetch the user did not ask for, and because §2.5 means no silent network calls — the first fetch of the weights is a network call, and it needs a click. Declining leaves stance `unrated`, which is a first-class state that produces a `Degradation` rather than a silent gap.

The self-hosted build stops being a quality tier. It remains for Mode B (bring-your-own inference endpoint), which is a different thing.

**What Phase 2 settled about the NER half of this ADR.** Rule-based NER stays. Its failure modes, measured on the fixture articles: wink's lite tagger mislabels the second word of some organisation names, and no pronouns are resolved, so epithet lists come out partial. Partial is the honest word — every epithet displayed is anchored to a span that is genuinely in the text. A partial list is not misleading in the way a wrong one would be, and both limits are stated in `docs/DETECTORS.md` next to the output they affect.

---

### ADR-004 — `Source.stance` gains an `unrated` member

**Status:** accepted · 2026-08-01

The brief's four-value stance enum has no representation for "the stance model did not run". That state is common: the user declined the NLI tier, the platform lacks WebGPU and WASM timed out, or Mode B is unreachable.

Adding `unrated` means the source is displayed, is never counted toward `Claim.state`, and produces a `Degradation`.

The rejected alternative was falling back to LLM stance judgement. That would violate §7.11 and would make the most consequential label in Panel B the one output with no calibration behind it. **There is no LLM stance path in this project** (ADR-013).

---

### ADR-005 — Retriever defaults: keyless tier first, Brave for BYOK web search, Tavily excluded

**Status:** accepted · 2026-08-01

Default with zero configuration: Wikipedia, Archive.org, and Google Fact Check Tools. Recommended BYOK web retriever: Brave — an independent index, so we do not inherit a single ranking prior, which matters for §2.4. Optional second: Exa, for negation-directed semantic queries where lexical search does poorly.

CORS is not a factor. MV3 extension pages and the service worker bypass CORS with `host_permissions`; verified against RDAP, Wikidata, and Archive.org, all of which additionally send `Access-Control-Allow-Origin: *`.

**Tavily is deliberately not a default.** It returns pre-digested, model-summarised content. Quote verification against a summary is vacuous, and §2.3 requires that evidence be retrieved rather than generated. Tavily may be implemented as an opt-in retriever; it may not be the default.

_Known gap:_ Google Fact Check Tools returns 403 without a key (verified 2026-08-01). It is free but needs a Google Cloud key, so "works with no keys" means Wikipedia and Archive.org only. This must be stated accurately in the options page and README rather than glossed.

---

### ADR-006 — Reference corpus ships as statistics, not text; two genres in v1

**Status:** accepted · 2026-08-01

Sources: Wikinews (CC BY 2.5) and public-domain newswire from the MOT corpus for the `news` genre; an English Wikipedia sample (CC BY-SA 4.0) for `encyclopedic`.

Both principal sources are **copyleft**. We therefore ship only the derived percentile tables, the derivation script, and a document-ID manifest — never corpus text. Percentile tables are aggregate statistics, which keeps the Apache-2.0 licence of this repository unambiguous and keeps the bundle small.

Genre is labelled **by source, not by classifier**. A genre classifier would inject an uncalibrated confidence into the pipeline, which §11.2 forbids.

**There is no permissively-licensed opinion or blog corpus** we could find. v1 therefore supports two genres and renders opinion content against the `news` baseline with an explicit note, rather than inventing a third baseline. `FramingReport.referenceCorpus.genre` is restricted to `news | encyclopedic` in the schema so a third genre cannot be added without a schema change and a corpus to back it.

---

### ADR-007 — Firefox deferred to Phase 7; one platform directory, not an abstraction layer

**Status:** accepted · 2026-08-01

Chrome and Edge through Phase 6. Firefox has no `sidePanel` (it has `sidebar_action`, with a different lifecycle), no offscreen documents, event pages rather than service workers, and different `storage.session` behaviour.

Rather than build a browser-abstraction layer before a second consumer exists, all UI is a plain React app with zero `chrome.*` calls, and every extension API call lives in `apps/extension/src/platform/`. Phase 7 ports that directory.

This is a seam, not a plugin system: one implementation, no registry, no config. README states Chrome-only from day one rather than implying parity.

---

### ADR-008 — "Verbatim" is defined as exact substring match over a normalised document

**Status:** accepted · 2026-08-01

§1.3 forbids fabricated citations and requires a verbatim quoted span provably present in the fetched document. A naive `document.includes(quote)` fails on smart quotes, en/em dashes, non-breaking spaces, soft hyphens, ligatures, HTML entity decoding, and collapsed whitespace — dropping _legitimate_ sources at an estimated 10–30% rate and burying real fabrications in the noise.

Verification is exact substring matching after: NFKC → fold quote/apostrophe/dash variants → strip zero-width and soft hyphens → collapse whitespace runs → trim. The normaliser returns an index map back to raw offsets, so `Source.quoteAnchor` always points into the original document and the reader can check us.

Anything that does not match under this predicate fails. Failure drops the source, logs a `Degradation`, and increments a counter surfaced in the eval report. No near-match tolerance, no fuzzy threshold, no "close enough" display with a caveat.

_This is the first test written in Phase 3, before its implementation._ The no-fabrication guarantee is only as strong as this predicate.

---

### ADR-009 — `contradicted` fires at one contradicting owner; `corroborated-multi-source` needs two

**Status:** **open** · revisit at Phase 6 · 2026-08-01

Rule R4 in `docs/EVIDENCE-STATES.md` assigns `contradicted` at C = 1, while S = 1 only reaches `corroborated-single-source`.

The asymmetry is deliberate: one document that disagrees establishes that a claim is disputed, which one document can settle; one document that agrees establishes only that two texts agree, which is the default state of a syndicated ecosystem and is what our retrieval is biased toward finding.

The argument against is serious. `contradicted` is the harshest label in the vocabulary and one NLI misclassification produces it — precisely the failure this project exists to design against. Mitigations live in the UI, not the rule: the single-owner banner, the source rendered inline beneath the state, and label copy that says "a source we found contradicts this" rather than "false".

**Revisit at Phase 6.** If measured `contradicts` precision is materially below `supports` precision, R4 becomes `C >= 2 or isPrimary`, and `EVIDENCE-STATES.md` gets the measured numbers.

---

### ADR-010 — Published fact-checks are displayed but never alter `Claim.state`

**Status:** accepted · 2026-08-01

`ClaimReview` results render above everything on the claim card, because published human work outranks anything we derive. They do not feed the state machine.

Two reasons. A fact-checker's verdict vocabulary is theirs — "mostly false", "missing context" — and mapping it onto ours is an interpretation we are not entitled to make, so we display `textualRating` verbatim. And laundering a third party's verdict into our state would make our state mean different things depending on invisible upstream availability.

Where a fact-check exists and our retrieval reaches `no-evidence-found`, both are shown, unreconciled. That is the accurate description of what happened.

---

### ADR-011 — Two of the brief's §10 budgets restated

**Status:** accepted · 2026-08-01 · approved by the brief's author before Phase 0

**Bundle.** One budget becomes two: JS/CSS ≤ 2 MB gzipped, total store package ≤ 50 MB. Forced by ADR-002.

**Panel B latency.** "First evidence card < 4 s" is unreachable: three LLM round trips (decontextualise, decompose, query-plan) plus fan-out, plus the slowest document fetch, precede the first verified source. Restated as: claim card with its decomposed questions visible < 4 s — which is achievable and is the auditable part — first verified source < 12 s, complete for 5 claims p95 < 25 s.

The 4 s figure is kept as a real gate on a real thing rather than deleted.

---

### ADR-012 — Eval runs a stratified subset per PR, full set nightly

**Status:** accepted · 2026-08-01

AVeriTeC is **CC-BY-NC-4.0** and its knowledge store is far too large for per-PR CI. It is fetched by script, never vendored; the repository stays Apache-2.0 and the eval data stays under its own licence.

Per PR touching a scoring or retrieval path: a versioned 250-claim stratified subset, cached in CI. Nightly and on release: the full set. Results commit to `eval/results/<date>-<sha>.json` either way, so regressions are visible in the diff. Variance across seeds is reported; single-run numbers are not results.

_Consequence to document, not hide:_ the non-commercial licence means a commercial fork of TruthLens cannot redistribute our eval data. The README must not let "Apache-2.0" imply otherwise.

---

### ADR-013 — No LLM ever assigns stance, state, or a fact

**Status:** accepted · 2026-08-01

The LLM's complete job list: extract candidate claims, decontextualise them, generate verification questions, generate search queries, and write a neutral one-sentence summary of passages it was handed — prompted to refuse when the passages do not support one.

It does not assign stance (NLI does), does not assign `Claim.state` (the rules in `EVIDENCE-STATES.md` do), does not produce a citation (retrieval does), and has no tools.

This is what bounds the blast radius of a successful prompt injection to "claim extraction is wrong", which is visible to the reader because the extracted sentence is displayed verbatim with its anchor. `LLMProvider` has no freeform completion method, so there is no path to attack.

---

### ADR-014 — Entity treatment renders as span lists only, with no valence number and no ordering

**Status:** accepted · 2026-08-01

Entity-treatment asymmetry is the honest form of "bias detection" and also the single most screenshot-able and most misusable output in the product. "Entity A: radical, embattled. Entity B: veteran, respected." is one crop away from an accusation.

It renders collapsed, as raw span lists with anchors, with no valence delta and no ordering that implies a winner. The measured `valence` stays in the export so the measure is auditable, and is not displayed before calibration (ADR-018).

_Argument against:_ collapsing the most interesting finding by default reduces its usefulness to the honest majority of users. Accepted, because the asymmetric cost is the point of this project.

---

### ADR-015 — Package selections, and the two with known problems

**Status:** accepted · 2026-08-01

Verified against the npm registry on 2026-08-01.

| Brief                  | Actual                                  | Note                                                                                                      |
| ---------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `@xenova/transformers` | `@huggingface/transformers` **4.2.0**   | Renamed. `Xenova/*` model repos are unchanged.                                                            |
| `c2pa-js`              | `@contentauth/c2pa-web` **0.13.1**, MIT | Old repo deprecated to `c2pa-js-legacy`. `c2pa-python` in Mode B for formats the JS build does not cover. |
| `exifr`                | `exifr` **7.1.3**                       | **Last published 2021-08-05.** Five years unmaintained.                                                   |
| `@crxjs/vite-plugin`   | **2.7.1**                               | Current.                                                                                                  |
| `wink-nlp`             | **2.4.0**, MIT                          | Current.                                                                                                  |

`exifr` is used anyway: it is pure JS, feature-complete for our needs, and there is no better-maintained alternative with comparable format coverage. Mitigations: pin exactly, fuzz it against the Phase 4 image fixture corpus including malformed files, and treat a parse failure as a `Degradation` rather than an exception. Recorded so the risk is not discovered later.

---

### ADR-016 — Highlights render in an overlay layer; page DOM is never mutated

**Status:** accepted · 2026-08-01

Wrapping page nodes breaks React reconciliation and `contenteditable`, and our spans would be silently destroyed or duplicated on re-render. The overlay is positioned from `Range.getClientRects()` and re-projects on scroll, resize, and a `MutationObserver` on the target subtree.

When re-anchoring fails, the highlight is removed and the finding stays in the panel marked as no longer locatable. A highlight pointing at the wrong text is worse than one pointing at nothing.

---

### ADR-017 — A second permanent non-goal: no author identification or stylometric deanonymisation

**Status:** accepted · 2026-08-01

§1.4 makes face search a permanent non-goal. The text-side equivalent — using stylometry to attribute anonymous or pseudonymous text to a known author — is the same instrument aimed at writers, and our §6.1 stylometry module is one small step from it.

`CONTRIBUTING.md` lists both as permanent non-goals: no face identification, no author identification. Neither is accepted as a PR regardless of stated purpose.

---

### ADR-018 — No confidence number appears in the UI before Phase 6

**Status:** accepted · 2026-08-01

`checkworthiness`, `stanceConfidence`, and entity `valence` exist in the schema from Phase 0 because the pipeline needs them and exports must be auditable. None is rendered until §11 calibration lands and each has a reliability diagram and an ECE figure in `docs/EVAL-REPORT.md`.

Where ECE exceeds threshold, the UI shows a qualitative band permanently — not as a temporary state pending a fix.

_Consequence for the phase gates:_ Phases 3–5 ship a UI containing no numbers at all. Phase 3's gate reports stance accuracy in the eval output, not in the product.

---

### ADR-019 — Highlighting uses the CSS Custom Highlight API, not an overlay layer

**Status:** accepted · 2026-08-22 (Phase 2)

ADR-016 forbade wrapping page text in `<span>` elements to highlight it: that mutation breaks React reconciliation, breaks `contenteditable`, and invalidates any `Range` the page is holding. The planned replacement was a positioned overlay layer drawing rectangles over `getClientRects()`.

The CSS Custom Highlight API does the same job without either problem. `CSS.highlights.set(name, new Highlight(...ranges))` paints ranges the browser already understands, styled through `::highlight()`. No wrapper nodes, no rectangle bookkeeping, nothing to reposition on scroll or resize or reflow.

The one write to the page is a single `<style>` element carrying the `::highlight` rule, appended once and identified by id.

_Consequences:_ Chrome 105+ only. The capture script feature-detects and simply does not highlight where the API is missing — the finding stays readable in the panel, which is where the result actually lives. Offsets are sent, never text, so a page cannot be induced to mark up something the user did not select. Every range is rebuilt from a recorded text node and offset rather than by searching for the quote, so a page that changed underneath produces a short highlight rather than a wrong one.

_Argument against:_ an overlay would work in Firefox's older releases too, and Phase 7 ports `platform/`. Accepted because Firefox has supported the API since 140, and because the overlay's scroll-and-reflow bookkeeping is a permanent maintenance cost paid to support browsers we do not yet target.
