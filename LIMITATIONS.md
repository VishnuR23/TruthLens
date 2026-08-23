# Limitations

Written the way a limitations section should be written: the failures first, in the plainest available language, with no hedging about how they are being addressed.

If you are about to put a screenshot of this tool into an argument about a person, this is the page you should have read.

---

## The tool does not work yet

Phase 2 of 7. The framing detectors are implemented and run on your device. No retriever, no stance model, and no provenance check is implemented yet — the provenance and evidence panels render a fixture, and the panel says so above them. Everything below describes limitations that will still be true when they are implemented.

## What no output means

**No panel produces a verdict, and no state is a truth value.**

- `contradicted` does not mean false. It means at least one document we found disagrees.
- `corroborated-multi-source` does not mean true. Independent outlets can be independently wrong, and often are, early in a story.
- `no-evidence-found` does not mean unfounded. It usually means our retrievers are bad at this topic, the sources are paywalled, or the claim is recent.
- `not-verifiable-by-retrieval` is not a failure. For a large share of the claims worth arguing about it is the correct and complete answer, and it is used liberally.

A framing finding is not an accusation. "Unnamed attribution" describes a sentence, not a motive. Newspapers use unnamed sources for good reasons and bad ones, and this tool cannot tell you which.

## Evidence

**Retrieval is the ceiling.** We can only reason about documents we can find and fetch. Paywalled reporting, offline records, non-English sources, broadcast, and anything behind a login are invisible, and their absence looks identical to nothing existing.

**We inherit our retrievers' biases.** Searching against a claim as well as for it mitigates this; it does not remove it. If every retriever ranks the same documents highly, so do we.

**Deduplication by owning entity is imperfect.** It depends on Wikidata ownership data being present and current. Private holding structures, recent acquisitions, and outlets with no Wikidata entity will be undercounted as independent.

**Stance classification is a small model doing a hard task.** Natural-language inference on news prose misreads negation, sarcasm, conditionals, and reported speech. A source labelled `contradicts` may be quoting the claim in order to describe it.

**A single contradicting source flips a claim's state, while corroboration requires two.** This asymmetry is deliberate and [we are not certain it is right](docs/EVIDENCE-STATES.md#why-r4-fires-at-c--1). It is scheduled for revision against measured precision.

**Quote verification is strict and will drop good sources.** A quote must be an exact substring after normalisation. Documents that we extract imperfectly, or that changed between our fetch and the quote's origin, lose their source entirely. We would rather lose a real citation than show one we cannot prove.

## Framing

**English only.** Every detector is built on English cues, English syntax, and an English reference corpus. Non-English pages are detected and the panel is marked unsupported, because running these detectors on other languages produces findings that look real and are not.

**English, but not all of it.** The reference corpus is news and encyclopedic prose. Text that is neither — fiction, legal drafting, technical writing, transcripts, social media — will sit at extreme percentiles for reasons that have nothing to do with rhetoric. There is no opinion or blog baseline because no permissively-licensed corpus for one exists.

**Dialect and register are not neutral.** Cue-based detection reflects the varieties of English in the corpus. Writers whose English differs from it — second-language writers, regional varieties, non-academic registers — will be measured against a baseline that is not theirs. This is the same mechanism that makes AI-detection tools discriminatory, and it does not disappear because we refuse to make an authorship claim.

**Entity treatment shows a difference, not a justification.** If an article calls one person "veteran" and another "embattled", that may be accurate reporting or it may be editorialising. This tool cannot distinguish them and does not try. It is the most misusable output in the product, which is why it renders collapsed, without a valence number, and without any ordering that implies a winner.

**Rule-based detectors are coarse.** When findings are produced before the models finish loading they are labelled `rule-based`, and they miss more.

## Provenance

**A valid manifest proves signed history, not truth.** It says an image travelled a recorded path from a recorded device. It says nothing about what the image depicts or what a caption claims it depicts.

**Absence of a manifest means nothing at all.** Social platforms strip metadata on upload and transcode. Messaging apps strip it. Email clients do not preserve it. Screenshots destroy it. The overwhelming majority of real photographs on the internet carry no credentials, and this tool renders that in neutral type because treating it as suspicious would be wrong roughly always.

**Signed is not signed by a currently trusted key.** Certificates expire and have been revoked. Both axes are reported separately and neither should be read as the other.

**Watermark detection is only as available as the provider makes it.** Where no public verification API exists we say so rather than implying a capability we do not have.

**Domain age is not a signal on its own.** A young domain is a young domain. Good outlets are founded; bad ones buy aged domains.

**Perceptual hashing sees only your own history.** It answers "have I looked at this image before", not "where else does this exist".

## Statistical text signals

Off by default. Hidden entirely below 300 words. Gated behind a disclosure carrying the measured false-positive rate from our own evaluation set.

They describe properties of text: sentence-length variance, burstiness, type-token ratio, function-word distribution. They are not evidence of authorship, they cannot be made into evidence of authorship, and the moment they are read that way they become a mechanism for accusing second-language writers of cheating.

The RAID benchmark — six million generations across eleven generators, eight domains, and eleven adversarial attacks — shows detectors degrade sharply on unseen models, unseen domains, changed decoding, or light paraphrasing. This is not a solvable engineering problem that we have declined to solve.

## Security and adversarial input

**Everything read from a page is attacker-controlled.** A successful prompt injection can make claim extraction wrong. It cannot manufacture a source, a quote, or a state: language models in this project never assign stance, never assign a claim's state, never produce a citation, and have no tools.

**Our canary suite covers the injection classes we thought of.** Novel ones exist.

**We are not a defence against a compromised browser.**

## Operational

**Costs money in bring-your-own-key mode.** Evidence retrieval makes model calls and search calls against your key. An estimate is shown before running and a session total while running.

**Slow, by the standards of a browser extension.** Evidence involves several model round trips and fetching documents from the open internet.

**Chrome and Edge only.** Firefox has no `sidePanel`, a different sidebar lifecycle, and no offscreen documents. A port is planned and is not done.

**On-device inference needs a capable machine.** Where WebGPU is unavailable, models fall back to WASM and get materially slower.

## Things we could be wrong about

Recorded honestly rather than defended:

- The `contradicted`-at-one-source rule may be too aggressive. [ADR-009](DECISIONS.md), open.
- Rule-based named-entity recognition may miss enough entities to make entity treatment misleading rather than merely incomplete. [ADR-003](DECISIONS.md), to be measured.
- Check-worthiness filtering is the most common failure mode in tools of this genre. An over-eager extractor produces a wall of noise; a timid one misses the claim that mattered.
- Rendering entity treatment collapsed protects against misuse and reduces usefulness for the honest majority. We chose the asymmetry deliberately and may have chosen wrong.
