## What this changes

<!-- And why. If it changes a documented decision, say which one. -->

## Evidence it works

<!-- Paste the output. Test results, a before/after, the eval numbers — not a description of them. -->

## Checks

- [ ] `pnpm verify` passes locally
- [ ] Tests alongside the change, not deferred
- [ ] No placeholder code: no `TODO: implement`, no stub returning fake data outside a module named for being a fixture
- [ ] `pnpm codegen` run and the generated files committed, if the schema changed
- [ ] `DECISIONS.md` updated, if this makes a choice with a real argument against it
- [ ] `DEVIATIONS.md` updated, if this departs from the documented design

## Non-goals

By opening this, I confirm it does not add:

- [ ] Face identification, or an integration with any face-search service
- [ ] Author identification, stylometric deanonymisation, or text-to-author matching
- [ ] An AI-authorship classifier, percentage, confidence, or label
- [ ] An aggregate score, verdict badge, or anything combining the three panels
- [ ] Telemetry, analytics, or error reporting to a server
- [ ] A political-axis or ideology label
- [ ] Paywall circumvention, robots.txt violation, or rate-limit evasion

<!-- These are permanent non-goals, not backlog items. See CONTRIBUTING.md. -->

## If this touches evidence, scoring, or retrieval

- [ ] No fabricated citation is possible: every source is fetched during the request and every quote verified against the fetched document
- [ ] No language model assigns a stance, a claim state, or a fact
- [ ] No confidence number reaches the interface without a reliability diagram behind it
- [ ] Absence of a signal renders neutrally, never as a warning
