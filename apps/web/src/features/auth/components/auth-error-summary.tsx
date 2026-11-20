import type { RefObject } from "react";

export type AuthFieldError = {
  id: string;
  message: string;
};

type AuthErrorSummaryProps = {
  errors: AuthFieldError[];
  summaryRef: RefObject<HTMLDivElement | null>;
};

/**
 * Submit-time summary at the top of the form. Each line links to its field,
 * and the summary itself takes focus so a screen reader reads every error.
 */
export function AuthErrorSummary({ errors, summaryRef }: AuthErrorSummaryProps) {
  if (errors.length === 0) {
    return null;
  }

  return (
    <div
      ref={summaryRef}
      tabIndex={-1}
      role="alert"
      className="border-signal bg-red-wash focus-visible:outline-brand-ink border border-l-2 p-4 focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <p className="type-small text-signal font-semibold">Check the form</p>
      <ul className="mt-2 flex flex-col gap-1">
        {errors.map((error) => (
          <li key={error.id}>
            <a
              href={`#${error.id}`}
              className="type-caption text-signal focus-visible:outline-brand-ink underline decoration-1 underline-offset-[3px] hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {error.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
