import type { Claim, EvidenceReport, Source } from '@veritas-lens/shared';
import type { ReactNode } from 'react';

import { EVIDENCE_STATE, SKIPPED_REASON, STANCE } from '../copy.js';
import { NoInformation, Quoted, Section } from './Section.js';

/**
 * A source counts toward a claim's state only if the stance model rated it. Sources it did
 * not rate are still shown — dropping them would hide what we read — but they take a hollow
 * ledger mark, so the arithmetic behind the state is visible without being spelled out.
 */
const counts = (source: Source): boolean =>
  source.stance === 'supports' || source.stance === 'contradicts';

function SourceRow({ source }: { source: Source }): ReactNode {
  return (
    <li className="flex gap-2.5">
      <span className="ledger-mark" data-counted={counts(source)} aria-hidden />
      <div className="min-w-0 flex-1 py-1">
        <div className="flex flex-wrap items-baseline gap-x-2 font-mono text-[10px] text-ink-quiet">
          <span>{STANCE[source.stance]}</span>
          <span aria-hidden>·</span>
          <span className="truncate">{source.publisher}</span>
          {source.isPrimary ? <span className="text-mark">primary source</span> : null}
          {source.paywalled ? <span>paywalled</span> : null}
        </div>
        <Quoted>{source.quote}</Quoted>
        <a
          href={source.url}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-0.5 block truncate font-mono text-[10px] text-mark underline underline-offset-2"
        >
          {source.canonicalUrl}
        </a>
      </div>
    </li>
  );
}

function ClaimCard({ claim }: { claim: Claim }): ReactNode {
  const state = EVIDENCE_STATE[claim.state];
  const counted = claim.sources.filter(counts).length;

  return (
    <article className="border-t border-rule pt-3 first:border-t-0 first:pt-0">
      <Quoted>{claim.asWritten}</Quoted>

      <p className="mt-2 font-mono text-[11px]">{state.label}</p>
      <p className="text-ink-quiet">{state.meaning}</p>

      {claim.independentOwners === 1 ? (
        <p className="mt-1.5 text-ink-quiet">
          Everything below traces to a single owning entity. Twelve outlets owned by one group
          is one source.
        </p>
      ) : null}

      <details className="mt-2.5">
        <summary className="cursor-pointer font-mono text-[10px] text-ink-quiet">
          questions we tried to answer ({claim.questions.length})
        </summary>
        <ul className="mt-1.5 list-disc space-y-1 pl-4">
          {claim.questions.map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ul>
      </details>

      {claim.sources.length === 0 ? (
        <NoInformation>No documents were retrieved for this claim.</NoInformation>
      ) : (
        <>
          <p className="mt-2.5 font-mono text-[10px] text-ink-quiet">
            {counted} of {claim.sources.length} counted · {claim.independentOwners}{' '}
            {claim.independentOwners === 1 ? 'owner' : 'owners'} · rule {claim.stateRule}
          </p>
          <ul className="mt-1.5 space-y-2">
            {claim.sources.map((source) => (
              <SourceRow key={source.url} source={source} />
            ))}
          </ul>
        </>
      )}
    </article>
  );
}

export function EvidencePanel({ report }: { report: EvidenceReport }): ReactNode {
  const sourceCount = report.claims.reduce((total, claim) => total + claim.sources.length, 0);
  const status =
    report.claims.length === 0
      ? 'no claims'
      : `${report.claims.length} claims · ${sourceCount} sources`;

  return (
    <Section title="evidence" status={status}>
      {report.claims.length === 0 ? (
        <NoInformation>
          Nothing in this selection was a checkable factual claim. Opinions, predictions, and
          value judgements are left alone.
        </NoInformation>
      ) : (
        <div className="space-y-4">
          {report.claims.map((claim) => (
            <ClaimCard key={claim.id} claim={claim} />
          ))}
        </div>
      )}

      {report.skipped.length > 0 ? (
        <details className="mt-4 border-t border-rule pt-3">
          <summary className="cursor-pointer font-mono text-[10px] text-ink-quiet">
            deliberately not checked ({report.skipped.length})
          </summary>
          <ul className="mt-2 space-y-2">
            {report.skipped.map((skipped) => (
              <li key={skipped.anchor.quote.exact}>
                <Quoted>{skipped.anchor.quote.exact}</Quoted>
                <span className="ml-1.5 font-mono text-[10px] text-ink-quiet">
                  {SKIPPED_REASON[skipped.reason] ?? skipped.reason}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </Section>
  );
}
