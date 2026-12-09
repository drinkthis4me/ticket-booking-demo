import type { EventDetailDto, EventInventoryDto } from "@ticket-booking/types";

import type { EventInventoryResult } from "./load-event-inventory";

export type EventTicketAction =
  | { kind: "find_seats"; label: "Find seats"; disabled: false }
  | { kind: "sold_out"; label: "Sold out"; disabled: true }
  | { kind: "not_on_sale"; label: "Not on sale yet"; disabled: true }
  | { kind: "sales_closed"; label: "Sales closed"; disabled: true }
  | { kind: "not_available"; label: "Not available"; disabled: true }
  | { kind: "none"; label: null; disabled: false };

const NON_PURCHASABLE_LIFECYCLES = new Set(["cancelled", "postponed", "ended"]);

const NON_PURCHASABLE_AVAILABILITY = new Set([
  "sold_out",
  "not_available",
  "temporarily_unavailable",
]);

function isLifecyclePurchasable(event: EventDetailDto): boolean {
  return !NON_PURCHASABLE_LIFECYCLES.has(event.eventLifecycle);
}

function isBeforeOnSale(event: EventDetailDto, now: Date): boolean {
  const { onSaleAt } = event.ticketing;
  if (!onSaleAt) return false;
  return now.getTime() < new Date(onSaleAt).getTime();
}

function isAfterSalesEnd(event: EventDetailDto, now: Date): boolean {
  const { salesEndAt } = event.ticketing;
  if (!salesEndAt) return false;
  return now.getTime() > new Date(salesEndAt).getTime();
}

function isInventoryBlocked(inventory: EventInventoryDto): boolean {
  // Empty sections are treated as not available.
  if (inventory.sections.length === 0) return true;
  return inventory.sections.every((section) =>
    NON_PURCHASABLE_AVAILABILITY.has(section.availability),
  );
}

export interface ResolveTicketActionOptions {
  now: Date;
  inventoryResult?: EventInventoryResult;
}

/**
 * Resolve the page's purchase action from event business state.
 * Order: lifecycle -> ticketing window (inclusive boundaries) -> inventory availability.
 * Inventory fetch failures do not block the CTA.
 */
export function resolveTicketAction(
  event: EventDetailDto,
  options: ResolveTicketActionOptions,
): EventTicketAction {
  if (!isLifecyclePurchasable(event)) {
    return { kind: "none", label: null, disabled: false };
  }

  if (isBeforeOnSale(event, options.now)) {
    return { kind: "not_on_sale", label: "Not on sale yet", disabled: true };
  }

  if (isAfterSalesEnd(event, options.now)) {
    return { kind: "sales_closed", label: "Sales closed", disabled: true };
  }

  const { inventoryResult } = options;
  if (inventoryResult?.status === "ready" && isInventoryBlocked(inventoryResult.data)) {
    const allSoldOut =
      inventoryResult.data.sections.length > 0 &&
      inventoryResult.data.sections.every((section) => section.availability === "sold_out");

    if (allSoldOut) {
      return { kind: "sold_out", label: "Sold out", disabled: true };
    }

    return { kind: "not_available", label: "Not available", disabled: true };
  }

  return { kind: "find_seats", label: "Find seats", disabled: false };
}
