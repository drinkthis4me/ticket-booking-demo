import type { ReactNode } from "react";

type StatusPageProps = {
  /** HTTP-style ledger code: 404 or 500. */
  code: string;
  /** Signal label for service failures. Omit for an unmatched URL. */
  label?: string;
  title: string;
  description: string;
  children: ReactNode;
};

/**
 * Shared ledger-notice layout for full-page status screens. Kept intentionally
 * plain per DESIGN.md 10.16 and 11.13–11.14: one rule, one sentence, one
 * explanation, and a quiet action row.
 */
export function StatusPage({ code, label, title, description, children }: StatusPageProps) {
  return (
    <section
      data-slot="status-page"
      data-status={code}
      role={label ? "alert" : undefined}
      aria-labelledby="status-page-title"
      className="page-container pt-8 pb-16 md:pt-12 md:pb-24"
    >
      <div className="grid-12">
        <div className="col-span-4 md:col-span-8 lg:col-span-7">
          <div className="border-ash flex items-baseline justify-between gap-4 border-t pt-3">
            <span className="type-caption text-slate tabular">{code}</span>
            {label ? <span className="type-caption text-signal">{label}</span> : null}
          </div>

          <h1 id="status-page-title" className="type-display-2 mt-8 md:mt-12">
            {title}
          </h1>
          <p className="type-body-lg text-slate mt-3 max-w-[52ch] md:mt-4">{description}</p>

          <div className="mt-8 flex flex-wrap items-center gap-4 md:gap-6">{children}</div>
        </div>
      </div>
    </section>
  );
}
