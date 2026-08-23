# Provenance: attribution

**Source.** Assembled for this project.

**Basis.** The reporting-verb list is drawn from the description of speech and thought reporting in Quirk et al. (1985) plus the reporting verbs conventional in English-language news writing. The unnamed-source list was written by examining the standard hedged-attribution constructions described in newsroom style guidance on sourcing — the constructions that credit a statement to somebody a reader cannot identify or contact.

**Licence.** Apache-2.0, as part of this repository.

**What this measures.** The ratio of attributions a reader could follow up to attributions they could not. It does not measure whether a source should have been named. Anonymity protects sources for good reasons, and a story built on unnamed sources may be the most careful reporting available on its subject.

**Known limitations.** Named attribution is detected by proximity of a reporting verb to a proper noun or a title from `NAMING_MARKERS`, which will miss names the part-of-speech tagger does not recognise as proper nouns — a systematic problem for non-Western names, which the tagger's training data under-represents. That failure biases the measure toward reporting non-Western sources as unnamed, and it is the most important known defect in this detector. The lexical fallback path, with no part-of-speech information, matches only the explicit phrases and therefore undercounts both categories.

**Date.** 2026-08-08.
