import type { EventDetailDto } from "@ticket-booking/types";

export type EventTicketAction =
  | { kind: "find_seats"; label: "Find seats" }
  | { kind: "none"; label: null };

/**
 * The page's purchase action from event business state.
 * Availability (sold out / low / section counts) is shown only in the inventory section.
 */
export function resolveTicketAction(event: EventDetailDto): EventTicketAction {
  if (
    event.eventLifecycle === "cancelled" ||
    event.eventLifecycle === "postponed" ||
    event.eventLifecycle === "ended"
  ) {
    return { kind: "none", label: null };
  }

  return { kind: "find_seats", label: "Find seats" };
}
