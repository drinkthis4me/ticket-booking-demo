import Link from "next/link";

import { routes } from "@/lib/routes";

type WordmarkProps = {
  /** All-paper lockup for ink surfaces. */
  inverse?: boolean;
};

/**
 * The wordmark is the mark: Archivo 700, tight tracking, no tagline or glyph.
 * The whole lockup links home and is never underlined on hover.
 */
export function Wordmark({ inverse = false }: WordmarkProps) {
  return (
    <Link
      href={routes.home}
      aria-label="LiveTickets"
      className="inline-flex shrink-0 items-baseline text-xl font-bold tracking-[-0.035em] no-underline hover:no-underline md:text-2xl"
    >
      <span className={inverse ? "text-paper" : "text-brand-ink"}>Live</span>
      <span className={inverse ? "text-paper" : "text-brand-red"}>Tickets</span>
    </Link>
  );
}
