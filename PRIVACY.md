# Privacy

## The short version

TruthLens collects nothing. There is no telemetry, no analytics, no crash reporting, and no usage statistics — absent from the codebase, not switched off by a setting. We do not operate a server, we cannot see what you analyse, and we have no account system to attach anything to.

You can verify this rather than trust it. Search the repository for `fetch(`, `XMLHttpRequest`, or `navigator.sendBeacon`. Every network call is in a provider or retriever module, is triggered by an action you took, and goes to an endpoint the options page named before the first request.

> **Where this actually stands (Phase 2).** The extension still makes **no network requests at all**. The framing detectors are implemented and run entirely on your device, on text you selected, with no key and no upload. No retriever, provider, or remote model is implemented, and there is no options page yet. The rest of this document describes the design each piece is being built to, and a row in the table below becomes true only when the phase that implements it ships. It is written now so that it is a commitment rather than a description written afterwards to fit whatever got built.

## What stays on your device, always

- The text you select and the page it came from
- The Framing panel in its entirety — detectors, lexicons, reference-corpus statistics, and models all run locally with no network
- Content Credentials verification, EXIF reading, and perceptual hashing
- Your local history of previously analysed images, in IndexedDB
- Provider API keys, in `chrome.storage.session` where the platform allows, which is cleared when the browser closes and is never written to disk
- Every analysis result, unless you export one yourself

## What leaves your device, and only when you act

Nothing leaves before you invoke an analysis. When you do, and only for the panels you have enabled:

| Goes to                                   | What it receives                                                  | Why                                      |
| ----------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------- |
| The model provider you configured         | The selected text, inside a delimited data block, and our prompts | Extracting and decontextualising claims  |
| The search providers you configured       | Generated search queries — not the page text                      | Finding documents                        |
| Websites returned by those searches       | An ordinary HTTP request from your browser                        | Reading the documents themselves         |
| `rdap.org` / registry RDAP servers        | The publisher's domain name                                       | Domain registration date                 |
| `wikidata.org`                            | The publisher's name or domain                                    | Ownership chain                          |
| `web.archive.org`                         | The page URL                                                      | First snapshot, and stealth-edit diffing |
| Google Fact Check Tools, if you add a key | The decontextualised claim text                                   | Existing published fact-checks           |
| `huggingface.co`, once per model          | A model file request                                              | Downloading model weights                |

Reverse-image search sends nothing until you click a link, at which point you are in a new tab on that provider's site under their terms.

The options page enumerates this before your first request, per provider, and you choose which providers exist at all. Configure none and the Framing panel still works completely, offline.

## What we deliberately do not do

- **No face search.** Not integrated, not built, not accepted as a contribution. A tool that identifies strangers from photographs is a stalking instrument regardless of intent.
- **No GPS coordinates by default.** If an image carries location data we tell you that it does. Showing you where takes a separate deliberate click, because the person in the photograph did not agree to have their location read out.
- **No page content sent to search providers.** Queries are generated from a claim; the page text is not transmitted to a retriever.
- **No analysis of pages you did not ask about.** Analysis is selection-triggered. Automatic per-domain analysis is opt-in, off by default, and refused entirely on a bundled list of sensitive contexts: webmail, banking, health portals, document editors, and localhost.
- **No history sync.** Your local image sightings stay local.

## Third parties

When you configure a provider, that provider's privacy policy applies to what it receives. We have no relationship with them, receive no share of your spending, and cannot see your usage. Choosing a local Ollama endpoint means nothing leaves your machine at all.

Model weights are downloaded from Hugging Face once, after a consent dialog stating the size, and cached locally. That request reveals to Hugging Face that someone downloaded a model, on the same terms as any other download from them.

## The optional proxy

`apps/api` is a self-hosted component for teams. **We do not run an instance of it and never will.** If you deploy it, you become the operator: it sits between your users and their providers and could observe what they read. The shipped configuration logs no request bodies and persists nothing, and we would ask you to keep it that way.

## Exports

An exported analysis contains the source URLs, quoted spans, timestamps, model versions, and prompt hashes needed to reproduce it. It goes where you send it. Reproducibility is the point, and it means an export is not anonymous with respect to what you were reading.

## Changes

This file changes with the code that makes it true. Its history is the changelog.
