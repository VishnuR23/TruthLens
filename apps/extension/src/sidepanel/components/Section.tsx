import { useId, useState, type ReactNode } from 'react';

/**
 * A collapsible panel. The three panels are siblings and never combine, so there is no
 * numbering here and no shared summary above them: a reader who wants one number has to make
 * it up themselves rather than be handed it.
 */
export function Section({
  title,
  status,
  defaultOpen = true,
  children,
}: {
  title: string;
  /** What ran, in the tool's voice — "3 findings · local, no network". Never a score. */
  status: string;
  defaultOpen?: boolean;
  children: ReactNode;
}): ReactNode {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();

  return (
    <section className="border-b border-rule">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => {
            setOpen((wasOpen) => !wasOpen);
          }}
          className="flex w-full items-baseline gap-2 px-4 py-3 text-left hover:bg-raise"
        >
          <span
            aria-hidden
            className="font-mono text-ink-quiet text-[10px] leading-5 select-none"
          >
            {open ? '−' : '+'}
          </span>
          <span className="font-mono text-[12px] tracking-tight">{title}</span>
          <span className="ml-auto font-mono text-[10px] text-ink-quiet">{status}</span>
        </button>
      </h2>
      <div className="disclosure-body" data-open={open} id={bodyId}>
        <div>
          <div className="px-4 pb-4">{children}</div>
        </div>
      </div>
    </section>
  );
}

/** Text set in the page's voice: anything quoted from the target or a fetched document. */
export function Quoted({ children }: { children: ReactNode }): ReactNode {
  return <q className="font-serif text-[13.5px] leading-relaxed">{children}</q>;
}

/**
 * Something we do not know. Deliberately the plainest element in the panel: body type,
 * quiet ink, no icon, no border, no colour. Absence of a signal is not a finding (§2.2).
 */
export function NoInformation({ children }: { children: ReactNode }): ReactNode {
  return <p className="text-ink-quiet">{children}</p>;
}
