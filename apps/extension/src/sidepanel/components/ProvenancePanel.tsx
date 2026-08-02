import type { ProvenanceReport } from '@veritas-lens/shared';
import type { ReactNode } from 'react';

import { NoInformation, Section } from './Section.js';

function Row({ label, children }: { label: string; children: ReactNode }): ReactNode {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-x-3 border-t border-rule py-1.5 first:border-t-0">
      <dt className="font-mono text-[10px] text-ink-quiet">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

const YEAR = new Intl.DateTimeFormat('en', { year: 'numeric', month: 'short' });
const asMonth = (iso: string): string => YEAR.format(new Date(iso));

export function ProvenancePanel({ report }: { report: ProvenanceReport }): ReactNode {
  const { publisher, c2pa, hiddenText } = report;

  return (
    <Section
      title="provenance"
      status={c2pa === undefined ? 'no image checked' : 'manifest read'}
    >
      {/* Content Credentials first: it is the strongest signal here and the one most likely
          to be over-read, so its note is not optional and is not collapsible. */}
      {c2pa === undefined ? (
        <NoInformation>{report.absenceDisclaimer}</NoInformation>
      ) : (
        <dl>
          <Row label="credentials">
            {c2pa.validationState}
            {c2pa.signer === undefined
              ? null
              : ` · signed by ${c2pa.signer.name}${c2pa.signer.onTrustList ? '' : ', not on a trust list'}`}
          </Row>
          <Row label="what it proves">{c2pa.note}</Row>
        </dl>
      )}

      {publisher === undefined ? null : (
        <dl className="mt-3">
          <Row label="domain">{publisher.domain}</Row>
          {publisher.rdapRegistered === undefined ? null : (
            <Row label="registered">{asMonth(publisher.rdapRegistered)}</Row>
          )}
          {publisher.firstArchived === undefined ? null : (
            <Row label="first archived">{asMonth(publisher.firstArchived)}</Row>
          )}
          {publisher.ownedBy === undefined || publisher.ownedBy.length === 0 ? null : (
            <Row label="owned by">
              {publisher.ownedBy.map((owner) => owner.name).join(', ')}
            </Row>
          )}
          <Row label="signs media">
            {publisher.signsMedia === true
              ? 'yes'
              : 'not that we can tell, which is the common case'}
          </Row>
        </dl>
      )}

      {hiddenText === undefined ? null : (
        <p className="mt-3 text-ink-quiet">
          {hiddenText.found
            ? `Text hidden from readers but visible to machines was found in ${hiddenText.spans.length} place(s): ${hiddenText.techniques.join(', ')}.`
            : 'No text hidden from readers was found on this page.'}
        </p>
      )}
    </Section>
  );
}
