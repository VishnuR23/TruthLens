# Provenance: loaded language and propaganda techniques

**Source.** Cue list assembled for this project. Technique names taken verbatim from a published taxonomy.

**Taxonomy.** SemEval-2020 Task 11, "Detection of Propaganda Techniques in News Articles" (Da San Martino et al.), and the fourteen-technique scheme described in Da San Martino et al. (2019), "Fine-Grained Analysis of Propaganda in News Articles", EMNLP.

**Licence.** Apache-2.0 for this file and the cue list. The technique _names_ are used as terminology, which is how a defined taxonomy is meant to be used; no annotated data, span labels, or corpus from the shared task is vendored here. The task's annotated corpus is fetched by script in `packages/eval` under its own terms and is never redistributed.

**Why this taxonomy.** The names are defined, published, and arguable on the merits. The alternative is inventing our own vocabulary of accusation, and a label we made up is one nobody can contest.

**Coverage is partial, on purpose.** Eight of the fourteen techniques have characteristic wording a cue list can find. The remainder — bandwagon, reductio ad hitlerum, red herring, straw man, whataboutism, obfuscation, appeal to authority, repetition, slogans — require discourse-level reasoning about what a passage is doing relative to an argument. They are absent rather than approximated, because a cue-based approximation of "straw man" would produce confident nonsense.

**What a match means.** That the characteristic wording of a technique is present in that span. Not that the writer is running a propaganda operation, not that the sentence is false, and not that the technique was used deliberately. Every one of these words has legitimate uses: a dredging programme can genuinely be unprecedented and a policy can genuinely be draconian. The panel shows the span and says what the technique is; it does not say the writer was doing it.

**Known limitations.** Cue-based detection over-fires on opinion writing, which uses this vocabulary by convention, and under-fires on skilled propaganda, which does not need it. Entries marked `needsDisambiguation` occur commonly in neutral use ("toxic waste", "historic building") and require clause evidence before being reported.

**Date.** 2026-08-08.
