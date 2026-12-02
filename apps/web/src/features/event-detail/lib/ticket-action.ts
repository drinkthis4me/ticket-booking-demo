import type { EventDetailDto } from "@ticket-booking/types";

export type EventTicketAction =
  | { kind: "find_seats"; label: "Find seats" }
  | { kind: "join_waitlist"; label: "Join waitlist" }
  | { kind: "set_reminder"; label: "Set reminder" }
  | { kind: "none"; label: null };

/**
 * The page's purchase action for the current lifecycle and availability.
 * Action targets are placeholders until the seat-selection route ships.
 */
export function resolveTicketAction(event: EventDetailDto): EventTicketAction {
  const { availability, reminderEnabled, waitlistEnabled } = event.ticketing;

  if (
    event.eventLifecycle === "cancelled" ||
    event.eventLifecycle === "postponed" ||
    event.eventLifecycle === "ended"
  ) {
    return { kind: "none", label: null };
  }

  if (availability === "sold_out") {
    return waitlistEnabled
      ? { kind: "join_waitlist", label: "Join waitlist" }
      : { kind: "none", label: null };
  }

  if (availability === "not_available") {
    return reminderEnabled
      ? { kind: "set_reminder", label: "Set reminder" }
      : { kind: "none", label: null };
  }

  if (availability === "available" || availability === "low") {
    return { kind: "find_seats", label: "Find seats" };
  }

  return { kind: "none", label: null };
}
