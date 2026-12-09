import Link from "next/link";
import type { EventDetailDto } from "@ticket-booking/types";
import { Button } from "@ticket-booking/ui/components/button";

import { loadCurrentDate } from "@/lib/date/current-date-loader";
import { formatPrice } from "@/lib/format";
import { eventSeatsHref } from "@/lib/routes";

import { loadEventInventory } from "../lib/load-event-inventory";
import { resolveTicketAction, type EventTicketAction } from "../lib/ticket-action";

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
  href?: string;
  disabled?: boolean;
  size?: "md" | "lg";
}

/** Purchase action control. */
export function TicketActionButton({
  label,
  href,
  disabled = false,
  size = "lg",
}: TicketActionButtonProps) {
  if (href && !disabled) {
    return (
      <Button asChild size={size} data-slot="ticket-action">
        <Link href={href}>{label}</Link>
      </Button>
    );
  }

  return (
    <Button type="button" size={size} data-slot="ticket-action" disabled={disabled}>
      {label}
    </Button>
  );
}

async function resolveEventCtaAction(event: EventDetailDto): Promise<EventTicketAction> {
  const now = await loadCurrentDate();
  // Resolve lifecycle/window first; only fetch inventory when a purchase action is still possible.
  const precheck = resolveTicketAction(event, { now });
  if (precheck.kind !== "find_seats") {
    return precheck;
  }

  const inventoryResult = await loadEventInventory(event.id);
  return resolveTicketAction(event, { now, inventoryResult });
}

function actionHref(event: EventDetailDto, action: EventTicketAction): string | undefined {
  if (action.kind !== "find_seats") return undefined;
  return eventSeatsHref(event.slug, event.id);
}

/** Inline CTA for medium and wide layouts: action, then the from-price. */
export async function EventDetailCta({ event }: { event: EventDetailDto }) {
  const action = await resolveEventCtaAction(event);
  const startingPrice = event.ticketing.startingPriceMinor;

  if (action.kind === "none") {
    return null;
  }

  return (
    <div data-slot="event-detail-cta" className="flex flex-wrap items-end gap-x-6 gap-y-3">
      <TicketActionButton
        label={action.label}
        href={actionHref(event, action)}
        disabled={action.disabled}
      />
      {startingPrice !== undefined ? (
        <FromPrice amountMinor={startingPrice} currencyCode={event.ticketing.currencyCode} />
      ) : null}
    </div>
  );
}

/** Compact fixed bottom bar: from-price left, action right. */
export async function EventDetailBarCta({ event }: { event: EventDetailDto }) {
  const action = await resolveEventCtaAction(event);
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
        <TicketActionButton
          label={action.label}
          href={actionHref(event, action)}
          disabled={action.disabled}
          size="md"
        />
      </div>
    </div>
  );
}

export function EventDetailCtaFallback() {
  return (
    <div
      data-slot="event-detail-cta-fallback"
      className="flex flex-wrap items-end gap-x-6 gap-y-3"
      aria-hidden="true"
    >
      <div className="bg-ash/60 h-11 w-32 animate-pulse rounded" />
      <div className="bg-ash/60 h-8 w-20 animate-pulse rounded" />
    </div>
  );
}

export function EventDetailBarCtaFallback() {
  return (
    <div
      data-slot="event-detail-bar-cta-fallback"
      className="border-ash bg-paper fixed inset-x-0 bottom-0 z-30 border-t md:hidden"
      aria-hidden="true"
    >
      <div className="page-container flex h-16 items-center justify-between gap-4">
        <div className="bg-ash/60 h-8 w-20 animate-pulse rounded" />
        <div className="bg-ash/60 h-9 w-28 animate-pulse rounded" />
      </div>
    </div>
  );
}
