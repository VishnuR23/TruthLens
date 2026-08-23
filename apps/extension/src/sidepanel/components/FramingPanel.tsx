import type { FramingReport, Percentile } from '@truthlens/shared';
import type { ReactNode } from 'react';

import { NoInformation, Quoted, Section } from './Section.js';

/** Where "what this is not" goes. Every finding carries a fragment into this file. */
const DETECTOR_DOCS = 'https://github.com/VishnuR23/TruthLens/blob/main/docs/DETECTORS.md';

const MEASURE_LABEL: Record<keyof FramingReport['distributions'], string> = {
  hedgingDensity: 'hedging',
  intensifierDensity: 'intensifiers',
  namedAttributionRatio: 'named sources',
  sentenceLengthVariance: 'sentence variance',
  emotionalValenceRange: 'valence range',
};

/**
 * A percentile against a stated corpus, drawn as a position on a line rather than a number on
 * a dial. There is no "good" end: the marker sits where it sits, the median is marked, and
 * the corpus and genre are named underneath because a percentile without its baseline is
 * meaningless.
 */
function Distribution({ label, measure }: { label: string; measure: Percentile }): ReactNode {
  return (
    <div className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-x-2 py-1">
      <span className="font-mono text-[10px] text-ink-quiet">{label}</span>
      <span className="relative block h-3 border-b border-rule">
        <span className="absolute top-1 bottom-0 left-1/2 w-px bg-rule" aria-hidden />
        <span
          className="absolute top-0 bottom-0 w-0.5 bg-mark"
          style={{ left: `calc(${measure.percentile}% - 1px)` }}
          aria-hidden
        />
      </span>
      <span className="text-right font-mono text-[10px] text-ink-quiet">
        {Math.round(measure.percentile)}
      </span>
    </div>
  );
}

export function FramingPanel({
  report,
  selectedFinding,
  onSelectFinding,
}: {
  report: FramingReport;
  /** The finding currently highlighted in the page, or null. */
  selectedFinding: string | null;
  /** Null clears the highlight. Undefined when nothing can be highlighted. */
  onSelectFinding?: (findingId: string | null) => void;
}): ReactNode {
  if (!report.language.supported) {
    return (
      <Section title="framing" status={`${report.language.detected} not supported`}>
        <NoInformation>
          These detectors only work on English. Running them on {report.language.detected} text
          would produce findings that look real and are not, so they did not run.
        </NoInformation>
      </Section>
    );
  }

  const distributions = Object.entries(report.distributions) as Array<
    [keyof FramingReport['distributions'], Percentile]
  >;

  return (
    <Section title="framing" status={`${report.findings.length} findings · local, no network`}>
      {report.findings.length === 0 ? (
        <NoInformation>
          No rhetorical patterns matched. That is a statement about our detectors, not about the
          writing.
        </NoInformation>
      ) : (
        <ul className="space-y-3">
          {report.findings.map((finding) => {
            const selected = selectedFinding === finding.id;
            const fragment = finding.docsAnchor.split('#')[1] ?? '';
            return (
              <li key={finding.id}>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[10px] text-mark">{finding.technique}</span>
                  {finding.implementation === 'lexical' ? (
                    <span className="font-mono text-[10px] text-ink-quiet">rule-based</span>
                  ) : null}
                  {/* Every finding links to what it does not mean. One click, always there. */}
                  <a
                    className="ml-auto font-mono text-[10px] text-ink-quiet underline"
                    href={`${DETECTOR_DOCS}#${fragment}`}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    what this is not
                  </a>
                </div>
                <Quoted>{finding.anchors[0]?.quote.exact}</Quoted>
                <p className="text-ink-quiet">{finding.explanation}</p>
                {/* No page to paint on — an export, or a tab Chrome will not let us touch —
                    and the finding is still fully readable. The highlight is an affordance. */}
                {onSelectFinding === undefined ? null : (
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      onSelectFinding(selected ? null : finding.id);
                    }}
                    className={`mt-0.5 cursor-pointer font-mono text-[10px] underline ${
                      selected ? 'text-mark' : 'text-ink-quiet'
                    }`}
                  >
                    {selected ? 'clear highlight' : 'show in the page'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-4 border-t border-rule pt-3">
        {distributions.map(([key, measure]) => (
          <Distribution key={key} label={MEASURE_LABEL[key]} measure={measure} />
        ))}
        <p className="mt-1.5 text-ink-quiet">
          Percentiles against {report.referenceCorpus.displayName} (
          {report.referenceCorpus.genre},{' '}
          {report.referenceCorpus.documentCount.toLocaleString('en')} documents). Tick marks the
          median.
        </p>
      </div>

      {report.entityTreatment.length > 0 ? (
        <details className="mt-3 border-t border-rule pt-3">
          <summary className="cursor-pointer font-mono text-[10px] text-ink-quiet">
            how the text describes each named entity ({report.entityTreatment.length})
          </summary>
          <p className="mt-1.5 text-ink-quiet">
            The words the article attaches to each name. Differences may be warranted; this
            shows you that they exist, and you decide.
          </p>
          <ul className="mt-2 space-y-2">
            {report.entityTreatment.map((entity) => (
              <li key={entity.entity}>
                <span className="font-mono text-[11px]">{entity.entity}</span>
                <span className="ml-1.5 font-mono text-[10px] text-ink-quiet">
                  {entity.mentions} mentions
                </span>
                <div className="font-serif">
                  {entity.epithets.map((epithet) => epithet.text).join(' · ')}
                </div>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </Section>
  );
}
