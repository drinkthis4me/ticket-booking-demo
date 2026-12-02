import type { EventDetailDto } from "@ticket-booking/types";
import { Button } from "@ticket-booking/ui/components/button";

import { formatPrice } from "@/lib/format";

import { resolveTicketAction } from "../lib/ticket-action";

interface FromPriceProps {
  amountMinor: number;
  currencyCode: string;
  align?: "start" | "end";
  compact?: boolean;
}

/** `From $64` with the `incl. fees` note underneath. */
export function FromPrice({
  amountMinor,
  currencyCode,
  align = "start",
  compact = false,
}: FromPriceProps) {
  return (
    <p
      className={`flex flex-col ${align === "end" ? "items-end text-right" : "items-start"}`}
      data-slot="from-price"
    >
      <span className="type-small text-slate">
        <span className="type-caption">From </span>
        <span className={`${compact ? "type-title-2" : "type-title-1"} text-brand-ink tabular`}>
          {formatPrice(amountMinor, currencyCode)}
        </span>
      </span>
      <span className="type-caption text-slate">incl. fees</span>
    </p>
  );
}

interface TicketActionButtonProps {
  label: string;
  size?: "md" | "lg";
}

/**
 * Placeholder purchase control. The seat-selection route ships in a later
 * change; until then the button keeps the design shape without navigating.
 */
export function TicketActionButton({ label, size = "lg" }: TicketActionButtonProps) {
  return (
    <Button type="button" size={size} data-slot="ticket-action">
      {label}
    </Button>
  );
}

/** Inline CTA for medium and wide layouts: action, then the from-price. */
export function EventDetailCta({ event }: { event: EventDetailDto }) {
  const action = resolveTicketAction(event);
  const startingPrice = event.ticketing.startingPriceMinor;

  if (action.kind === "none") {
    return null;
  }

  return (
    <div data-slot="event-detail-cta" className="flex flex-wrap items-end gap-x-6 gap-y-3">
      <TicketActionButton label={action.label} />
      {startingPrice !== undefined ? (
        <FromPrice amountMinor={startingPrice} currencyCode={event.ticketing.currencyCode} />
      ) : null}
    </div>
  );
}

/** Compact fixed bottom bar: from-price left, action right. */
export function EventDetailBarCta({ event }: { event: EventDetailDto }) {
  const action = resolveTicketAction(event);
  const startingPrice = event.ticketing.startingPriceMinor;

  if (action.kind === "none") {
    return null;
  }

  return (
    <div
      data-slot="event-detail-bar-cta"
      className="border-ash bg-paper fixed inset-x-0 bottom-0 z-30 border-t md:hidden"
    >
      <div className="page-container flex h-16 items-center justify-between gap-4">
        {startingPrice !== undefined ? (
          <FromPrice
            amountMinor={startingPrice}
            currencyCode={event.ticketing.currencyCode}
            compact
          />
        ) : (
          <span />
        )}
        <TicketActionButton label={action.label} size="md" />
      </div>
    </div>
  );
}
