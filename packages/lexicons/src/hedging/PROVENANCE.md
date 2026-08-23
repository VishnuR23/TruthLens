# Provenance: hedging

**Source.** Assembled for this project. Not copied from any distributed lexicon file.

**Taxonomy followed.** Hyland, K. (2005), _Metadiscourse: Exploring Interaction in Writing_, Continuum — specifically the hedge category of the interactional metadiscourse model, and Hyland, K. (1998), _Hedging in Scientific Research Articles_, John Benjamins.

**Licence.** Apache-2.0, as part of this repository.

**Derivation.** The category structure (modal, epistemic verb, adverb, adjective, approximator, self-attribution) follows Hyland's description of how hedges operate. Members were written out from those category definitions by hand, restricted to forms that occur in general-audience English news and encyclopedic prose, and lemmatised so that a single entry covers a verb's inflections.

We did not copy a published word list. Hyland's own lists appear in copyrighted books, and the various circulating spreadsheet versions carry no clear licence. A compilation of common English words belonging to a described linguistic category is a factual assembly, and this one was made independently against the published category definitions rather than transcribed.

**What is deliberately absent.** The MPQA subjectivity lexicon (GPL) and NRC EmoLex and VAD (free for research, licensed for commercial use) are not used anywhere in this project and must not be introduced. Neither is compatible with an Apache-2.0 extension distributed through a store.

**The `needsDisambiguation` flag.** Roughly a fifth of these cues have a common non-epistemic reading. "May" is epistemic in _the dredging may remove sediment_ and deontic in _residents may apply until Friday_; "about" is an approximator in _about 240,000 tonnes_ and a preposition in _a report about dredging_. Entries carrying the flag are not reported by the detector on the cue alone — it requires the part-of-speech and clause evidence described in `docs/DETECTORS.md`. The lexical fallback path, which has no part-of-speech information, drops these cues entirely rather than guessing, and reports a lower hedge count as a result.

**Known limitations.** English only. Assembled against news and encyclopedic register; legal, technical, and conversational English hedge differently and will be measured against a baseline that is not theirs. The list favours precision over recall — a hedge we do not list is a hedge we do not count, which understates hedging density rather than inventing it.

**Date.** 2026-08-08. Reviewed when the reference corpus is rebuilt.
