import type { Analysis, Degradation } from '@truthlens/shared';
import { useEffect, useState, type ReactNode } from 'react';

import type { PageSpan, PanelState } from '../messages.js';
import {
  activeTabId,
  fetchPanelState,
  highlightInPage,
  subscribeToPanelState,
} from '../platform/browser.js';
import { EvidencePanel } from './components/EvidencePanel.js';
import { FramingPanel } from './components/FramingPanel.js';
import { ProvenancePanel } from './components/ProvenancePanel.js';
import { NoInformation } from './components/Section.js';
import { CAPTURE_FAILURE, DEGRADATION_COMPONENT, WILL_NOT_TELL_YOU } from './copy.js';

function Header({ subtitle }: { subtitle: string }): ReactNode {
  return (
    <header className="border-b border-rule px-4 pt-4 pb-3">
      <div className="flex items-baseline gap-2">
        <h1 className="font-mono text-[13px] tracking-tight">TruthLens</h1>
        <span className="font-mono text-[10px] text-ink-quiet">
          what this will not tell you
        </span>
      </div>
      <ul className="mt-1 text-ink-quiet">
        {WILL_NOT_TELL_YOU.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      {subtitle === '' ? null : (
        <p className="mt-2 truncate font-mono text-[10px] text-ink-quiet">{subtitle}</p>
      )}
    </header>
  );
}

/**
 * What did not run. Rendered above the panels rather than tucked at the bottom, because a
 * partial result that looks complete is the specific way tools like this mislead people. Same
 * ink as everything else: a component not running is not an alarm.
 */
function Degradations({ items }: { items: readonly Degradation[] }): ReactNode {
  if (items.length === 0) return null;
  return (
    <section className="border-b border-rule bg-raise px-4 py-3">
      <h2 className="font-mono text-[10px] text-ink-quiet">did not run ({items.length})</h2>
      <ul className="mt-1.5 space-y-1.5">
        {items.map((item) => (
          <li key={`${item.component}:${item.reason}:${item.detail ?? ''}`}>
            <span className="font-mono text-[10px]">
              {DEGRADATION_COMPONENT[item.component]}
            </span>
            <span className="ml-1.5 text-ink-quiet">{item.userMessage}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Which panels are real yet.
 *
 * Framing is computed from the selection. Provenance and evidence are still the sample in
 * packages/shared/src/fixtures, and a reader who does not know that will read invented sources
 * as things we found. The banner names the panels it applies to, and each line is deleted when
 * that panel gets a real implementation — not before.
 */
function FixtureBanner(): ReactNode {
  return (
    <p className="border-b border-rule px-4 py-2 font-mono text-[10px] text-ink-quiet">
      The provenance and evidence panels below are sample data — a fixture, not an analysis of
      this page. The framing panel is real: it was computed on this device from the text you
      selected, and nothing was sent anywhere.
    </p>
  );
}

function Result({
  analysis,
  highlights,
  tabId,
}: {
  analysis: Analysis;
  highlights: Readonly<Record<string, readonly PageSpan[]>>;
  tabId: number | null;
}): ReactNode {
  const [selected, setSelected] = useState<string | null>(null);

  const select = (findingId: string | null): void => {
    setSelected(findingId);
    if (tabId === null) return;
    highlightInPage(tabId, findingId === null ? [] : (highlights[findingId] ?? []));
  };

  return (
    <>
      <FixtureBanner />
      <Degradations items={analysis.degradations} />
      <FramingPanel
        report={analysis.framing}
        selectedFinding={selected}
        {...(tabId === null ? {} : { onSelectFinding: select })}
      />
      <ProvenancePanel report={analysis.provenance} />
      <EvidencePanel report={analysis.evidence} />
      <footer className="px-4 py-3 font-mono text-[10px] text-ink-quiet">
        {analysis.id} · engine {analysis.engineVersion} ·{' '}
        {new Date(analysis.createdAt).toLocaleString('en')}
      </footer>
    </>
  );
}

function Body({ state, tabId }: { state: PanelState; tabId: number | null }): ReactNode {
  switch (state.status) {
    case 'idle':
      return (
        <div className="px-4 py-4">
          <NoInformation>
            Select text on the page, then press Cmd+Shift+K or right-click and choose “Analyze
            selection”.
          </NoInformation>
        </div>
      );
    case 'working':
      return (
        <div className="px-4 py-4">
          <NoInformation>Reading the selection…</NoInformation>
        </div>
      );
    case 'failed': {
      const failure = CAPTURE_FAILURE[state.reason];
      return (
        <div className="px-4 py-4">
          <p className="font-mono text-[11px]">{failure.title}</p>
          <p className="text-ink-quiet">{failure.body}</p>
        </div>
      );
    }
    case 'ready':
      return <Result analysis={state.analysis} highlights={state.highlights} tabId={tabId} />;
  }
}

export function App(): ReactNode {
  const [state, setState] = useState<PanelState>({ status: 'idle' });
  const [tabId, setTabId] = useState<number | null>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    void activeTabId().then(async (tabId) => {
      if (tabId === null) {
        if (!cancelled) setState({ status: 'failed', reason: 'no-active-tab' });
        return;
      }
      const current = await fetchPanelState(tabId);
      if (cancelled) return;
      setTabId(tabId);
      setState(current);
      unsubscribe = subscribeToPanelState(tabId, setState);
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const subtitle =
    state.status === 'ready'
      ? ((state.analysis.target.kind === 'image'
          ? state.analysis.target.sourceUrl
          : state.analysis.target.title) ?? '')
      : '';

  return (
    <main className="min-h-full">
      <Header subtitle={subtitle} />
      <Body state={state} tabId={tabId} />
    </main>
  );
}
