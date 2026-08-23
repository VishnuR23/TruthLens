# Deviations from the build brief

Every place the implementation differs from BUILD BRIEF: TruthLens, with the reason. Appended to as work proceeds, never rewritten.

Deviations marked **approved** were raised before Phase 0 and accepted by the brief's author. Deviations marked **reported** are stated here for the record and may be reversed on request.

---

## Recorded at Phase 0 — 2026-08-01

### D-001 — Model set differs from §5.3 · approved (ADR-003)

The brief's candidates were to be verified rather than assumed. Measured from the Hugging Face API:

| Brief candidate                                   | Measured                       | Outcome                                                                                                     |
| ------------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `Xenova/nli-deberta-v3-small`                     | 161 MB int8 / 172 MB quantized | Rejected — exceeds the whole 120 MB budget alone. Replaced with `nli-deberta-v3-xsmall` quantized, 87.2 MB. |
| `Xenova/bert-base-NER`                            | 108.5 MB int8                  | Rejected — would consume the entire stance tier. Replaced with wink-nlp rule-based NER plus a gazetteer.    |
| `Xenova/all-MiniLM-L6-v2` "~23 MB int8"           | 23.0 MB int8                   | Confirmed, adopted.                                                                                         |
| VADER first, transformer only if it underperforms | —                              | Followed as written.                                                                                        |

Cost: lower entity-recognition recall in `FramingReport.entityTreatment`. Revisit if Phase 2 shows recall is bad enough to make the panel misleading rather than incomplete.

### D-002 — ~~Models bundled, not lazy-loaded with a consent dialog~~ · **withdrawn 2026-08-01**

Raised as: §5.3's lazy loading behind a download-size consent dialog is impossible because Chrome Web Store treats runtime ONNX/WASM fetching as remotely hosted code.

**This was wrong, and it was wrong in the direction that cost the brief's author a decision.** Chrome's documentation classifies WASM as code and models as data, and explicitly says models are not remotely hosted code. Only the onnxruntime-web `.wasm` binaries must be bundled; weights may be fetched and cached exactly as §5.3 describes. See the amendment to ADR-002 for the quoted policy language.

The brief was right. The deviation is withdrawn. The narrower true constraint — bundle the ORT WASM, point `env.backends.onnx.wasm.wasmPaths` at it — is recorded as D-017.

### D-003 — §10 bundle budget split in two · approved (ADR-011), rationale narrowed

"Extension bundle (excl. models) ≤ 2 MB gzipped" does not describe a package that also contains the onnxruntime-web binaries. Becomes: JS/CSS ≤ 2 MB gzipped, **and** total store package ≤ 50 MB. Both are CI-enforced by `scripts/check-bundle-size.mjs`.

The split survives D-002's withdrawal, but its justification shrinks: the package now has to carry the ORT WASM (tens of MB) rather than every model weight, so 50 MB is comfortable headroom rather than a hard ceiling. Measured at the Phase 1 gate: 0.31 MiB of 50 MiB, with no models or WASM yet.

### D-004 — §10 Panel B latency restated · approved (ADR-011)

"First evidence card < 4 s" is unreachable behind three LLM round trips plus fan-out plus the slowest document fetch. Becomes: claim card with decomposed questions visible < 4 s; first verified source < 12 s; complete for 5 claims p95 < 25 s. The 4 s gate is retained against the auditable part of the card rather than dropped.

### D-005 — `Source.stance` gains `unrated` · approved (ADR-004)

The brief's four-value enum cannot represent "the stance model did not run", which is a common real state. Added rather than falling back to LLM stance judgement, which §7.11 forbids.

### D-006 — Firefox parity deferred to Phase 7 · approved (ADR-007)

The brief leaves the timing open in §15. Chrome and Edge through Phase 6; `chrome.*` calls confined to `apps/extension/src/platform/`.

### D-007 — Tavily not implemented as a default retriever · reported (ADR-005)

§5.2 lists `TavilyRetriever` among the retrievers to implement. It returns pre-digested, model-summarised content, which makes quote verification vacuous and conflicts with §2.3. It may be an opt-in retriever; it is not a default and is not in the Phase 3 set. `BraveRetriever`, `ExaRetriever`, `WikipediaRetriever`, `GoogleFactCheckRetriever`, and `ArchiveOrgRetriever` are implemented as specified.

### D-008 — Reference corpus ships as statistics only, and covers two genres · reported (ADR-006)

§6.3 says to bundle a documented reference corpus of "permissively-licensed news + Wikipedia + blog text, genre-labeled". Two departures:

1. The available sources (Wikinews CC BY 2.5, Wikipedia CC BY-SA 4.0) are copyleft. We ship derived percentile tables, the derivation script, and a document-ID manifest — not corpus text — so the repository's Apache-2.0 licence stays unambiguous.
2. No permissively-licensed opinion or blog corpus was found. v1 ships `news` and `encyclopedic`; opinion content is scored against the `news` baseline with an explicit note. The schema restricts `genre` to those two values so a third cannot appear without a corpus behind it.

### D-009 — Eval runs a subset per PR · reported (ADR-012)

§11.3 says the harness runs in CI on any PR touching a scoring or retrieval path. AVeriTeC's knowledge store is too large for that. Per-PR runs use a versioned 250-claim stratified subset; the full set runs nightly and on release. Both commit results to `eval/results/`.

### D-010 — AVeriTeC licence disclosed as a constraint on downstream reuse · reported

AVeriTeC is CC-BY-NC-4.0. It is fetched by script and never vendored, so this repository stays Apache-2.0 — but a commercial fork cannot redistribute the eval data. §11 does not mention this; the README must state it so "Apache-2.0" does not imply more than it grants.

### D-011 — Google Fact Check Tools requires a key · reported (ADR-005)

§8 and §7.6 treat ClaimReview lookup as a keyless capability. It returns HTTP 403 without an API key (verified 2026-08-01). Free, but needs a Google Cloud key. The true zero-configuration retriever set is Wikipedia and Archive.org.

### D-012 — Package names corrected · reported (ADR-015)

`@xenova/transformers` → `@huggingface/transformers` 4.2.0 (renamed upstream). `c2pa-js` → `@contentauth/c2pa-web` 0.13.1 (old repo deprecated to `c2pa-js-legacy`). Model repository IDs under `Xenova/*` are unchanged and used as the brief names them.

### D-013 — `exifr` adopted despite being unmaintained · reported (ADR-015)

Last published 2021-08-05. No better-maintained pure-JS alternative with comparable format coverage. Pinned exactly, fuzzed against the Phase 4 fixture corpus including malformed files, parse failure treated as a `Degradation`.

### D-014 — Python pin relaxed to >= 3.12 · reported

§5 specifies Python 3.12. `apps/api` targets `>=3.12` so 3.13 toolchains work without a second interpreter. `uv` pins the exact version in CI.

### D-015 — A second permanent non-goal added · reported (ADR-017)

§1.4 makes face search a permanent non-goal. `CONTRIBUTING.md` adds a second: no author identification or stylometric deanonymisation. This is an addition to the brief's prohibitions, not a relaxation of them.

### D-016 — Schema additions beyond §4 · reported

Three fields the brief's TypeScript sketch does not have, all additive:

- `Analysis.reproducibility` — mode, per-component id/version/hash, token usage. §3 requires exports to carry model versions and prompt hashes; nothing in the §4 sketch held them.
- `Claim.stateRule` — which numbered rule in `EVIDENCE-STATES.md` fired. Makes the state machine auditable from an export.
- `Source.queryKind` — which query set surfaced the document. The audit trail for §2.4: a reader can see whether contradicting sources only ever arrive via negation-directed queries.

Plus `Source.quoteVerified`, typed as `const: true`, so the no-fabrication guarantee is visible in an exported JSON file rather than only in code.

## Recorded at Phase 1 — 2026-08-01

### D-017 — Only the ONNX runtime WASM is bundled; weights are fetched and cached · reported (ADR-002 amendment)

Supersedes D-002. transformers.js fetches its onnxruntime-web `.wasm` binaries from a CDN by default, and WASM is code under Chrome's definition. Those binaries are copied into the package at build time and `env.backends.onnx.wasm.wasmPaths` points at them. Model weights, tokenisers, and configs are data and are fetched at runtime into the Cache API behind the consent dialog §5.3 asks for.

### D-018 — The capture script is emitted by esbuild, not by crxjs · reported

§5 names `@crxjs/vite-plugin` and it is used for the manifest, the service worker, and the side panel. It has no facility for a script that is built and injected but never declared in `content_scripts`: `contentScripts.standaloneFiles` only changes how already-declared scripts are built, and the dev server writes nothing for a file rollup never sees, so `chrome.scripting.executeScript` would 404 during development.

`src/content/capture.ts` is therefore built by a twelve-line Vite plugin calling esbuild, to a stable `dist/capture.js`, in both dev and build. This is what lets the manifest carry no `host_permissions` at all — a declared content script would need broad `matches`, which is the difference between "read this tab, now, because you asked" and "read and change all your data on all websites" in the store listing.

### D-019 — shadcn/ui not yet used · reported

§5 lists shadcn/ui in the stack. Phase 1's panel is hand-written with Tailwind because there is one interactive component in it (a disclosure). Pulling in a component library to render three headings would be abstraction before the first use, let alone the second. Revisit in Phase 2, when span highlighting, filtering, and the options page arrive.

### D-020 — TypeScript pinned to 6.0.3, React on 19 · reported

TypeScript 7.0.2 is released, but `typescript-eslint@8.65.0` declares `typescript >=4.8.4 <6.1.0`. Linting the codebase with type information matters more than being on the newest compiler, so the toolchain is pinned to TS 6.0.3 until typescript-eslint supports 7.

§5 says React 18; React 19.2.8 is current and is what `@vitejs/plugin-react@6` targets. Using 18 would mean pinning against the ecosystem for no benefit.

### D-021 — No browser-level verification was performed · reported

The Phase 1 gate as written implies loading the unpacked extension and exercising it. At the author's instruction this was not done: the project is being open-sourced for others to run, and pointing an automated browser at arbitrary pages is an odd thing to do while building a tool whose primary security boundary is attacker-controlled page content.

What is verified is stated plainly in the Phase 1 gate summary. What is not: `chrome.sidePanel.open`, the context menu, the keyboard command, `scripting.executeScript` against a real page, and the panel's rendering in Chrome. Those are unexercised, and no claim is made about them.

## Recorded at Phase 2 — 2026-08-22

### D-022 — Highlighting is the CSS Custom Highlight API, not the planned overlay layer · reported (ADR-019)

§8 and ADR-016 specify an overlay layer positioned over `getClientRects()`. The CSS Custom Highlight API achieves the same result — ranges painted without touching the node tree — with no rectangle bookkeeping and no repositioning on scroll or reflow. The constraint ADR-016 exists to enforce, _never mutate page text nodes_, is met more completely than the overlay would have met it: there are no added nodes at all, only one `<style>` element. Costs Chrome 105+ / Firefox 140+; feature-detected, and the finding is fully readable in the panel without it.

### D-023 — `vader-sentiment` and `wink-nlp` are reached through typed local wrappers · reported

Neither ships usable type declarations for the calls this project makes: `vader-sentiment` ships none at all, and `wink-nlp` types `its.lemma` as taking model addons that its own `out()` signature does not accept. Rather than spread `any` through the detectors, each is reached through one small module — `packages/core/src/framing/vader.ts` and `wink.ts` — where the suppression is on a single line with the reason next to it. A rename in a minor release then becomes a compile error in one file rather than a silent `undefined` in a panel.

### D-024 — shadcn/ui still not used · reported (supersedes the revisit note in D-019)

D-019 said to revisit at Phase 2, when highlighting and filtering arrive. Highlighting arrived as a text button and a page-side paint; there is still one interactive component in the panel. The library is not pulled in. Revisit when the options page lands in Phase 4.

### D-025 — The performance test asserts the budget, not the measured time · reported

The Phase 2 gate names p95 < 1.2 s warm and < 200 ms lexical. Measured on 1,841 words: 97 ms and 35 ms, with a 62 ms one-time model load. `perf.test.ts` asserts the _budget_ rather than anything near the measurement, because a test pinned to this machine's timings fails on slower hardware for no reason a reader could act on. What it catches is an accidental quadratic, which is the regression worth catching.
