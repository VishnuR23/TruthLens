# Deviations from the build brief

Every place the implementation differs from BUILD BRIEF: veritas-lens, with the reason. Appended to as work proceeds, never rewritten.

Deviations marked **approved** were raised before Phase 0 and accepted by the brief's author. Deviations marked **reported** are stated here for the record and may be reversed on request.

---

## Recorded at Phase 0 — 2026-08-01

### D-001 — Model set differs from §5.3 · approved (ADR-003)
The brief's candidates were to be verified rather than assumed. Measured from the Hugging Face API:

| Brief candidate | Measured | Outcome |
|---|---|---|
| `Xenova/nli-deberta-v3-small` | 161 MB int8 / 172 MB quantized | Rejected — exceeds the whole 120 MB budget alone. Replaced with `nli-deberta-v3-xsmall` quantized, 87.2 MB. |
| `Xenova/bert-base-NER` | 108.5 MB int8 | Rejected — would consume the entire stance tier. Replaced with wink-nlp rule-based NER plus a gazetteer. |
| `Xenova/all-MiniLM-L6-v2` "~23 MB int8" | 23.0 MB int8 | Confirmed, adopted. |
| VADER first, transformer only if it underperforms | — | Followed as written. |

Cost: lower entity-recognition recall in `FramingReport.entityTreatment`. Revisit if Phase 2 shows recall is bad enough to make the panel misleading rather than incomplete.

### D-002 — Models bundled, not lazy-loaded with a consent dialog · approved (ADR-002)
§5.3 specifies lazy loading via transformers.js into the Cache API behind a consent dialog showing download size. Chrome Web Store rejects runtime ONNX/WASM fetching in MV3 as remotely hosted code. Weights ship inside the package; there is no download to consent to. The options page still enumerates what runs locally versus what leaves the device.

### D-003 — §10 bundle budget split in two · approved (ADR-011)
"Extension bundle (excl. models) ≤ 2 MB gzipped" cannot describe a package that must contain its models. Becomes: JS/CSS ≤ 2 MB gzipped, **and** total store package ≤ 50 MB. Both are CI-enforced.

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
