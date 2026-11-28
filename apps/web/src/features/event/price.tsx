import type { EventSummaryDto } from "@ticket-booking/types";

import { formatPrice } from "@/lib/format";

type PriceProps = {
  ticketing: EventSummaryDto["ticketing"];
  /** Prefixes the amount with the 12px slate `From` label. */
  showFrom?: boolean;
  /** Adds the 12px slate `incl. fees` note. */
  showNote?: boolean;
};

/** Published starting price; nothing is rendered before a price exists. */
export function Price({ ticketing, showFrom = false, showNote = false }: PriceProps) {
  const amountMinor = ticketing.startingPriceMinor;

  if (amountMinor === undefined) {
    return null;
  }

  return (
    <span className="tabular inline-flex flex-col items-end text-right">
      <span className="text-brand-ink text-base font-semibold">
        {showFrom ? <span className="type-caption text-slate font-medium">From </span> : null}
        {formatPrice(amountMinor, ticketing.currencyCode)}
      </span>
      {showNote ? <span className="type-caption text-slate">incl. fees</span> : null}
    </span>
  );
}
