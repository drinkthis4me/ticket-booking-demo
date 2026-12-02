import type { EventDetailDto } from "@ticket-booking/types";

/**
 * Postponed and cancelled events surface a Signal left-rule notice instead of
 * the purchase action, per DESIGN.md 11.3.
 */
export function EventDetailNotice({ event }: { event: EventDetailDto }) {
  const { eventLifecycle, statusNotice } = event;

  if (eventLifecycle !== "cancelled" && eventLifecycle !== "postponed") {
    return null;
  }

  const title =
    eventLifecycle === "cancelled"
      ? "This event has been cancelled."
      : "This event has been postponed.";
  const explanation =
    statusNotice ??
    (eventLifecycle === "cancelled"
      ? "All ticket purchases are refunded in full to the original payment method."
      : "Tickets already purchased remain valid for the new date, or can be refunded.");

  return (
    <div
      role="alert"
      data-slot="event-detail-notice"
      className="border-signal border-l-2 py-2 pl-4"
    >
      <p className="type-title-2 text-brand-ink">{title}</p>
      <p className="type-small text-slate mt-1">{explanation}</p>
    </div>
  );
}
