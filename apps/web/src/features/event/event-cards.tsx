import type { EventSummaryDto } from "@ticket-booking/types";

import { EventCard } from "./event-card";

interface EventCardsProps {
  events: EventSummaryDto[];
  now: Date;
}

export function EventCards({ events, now }: EventCardsProps) {
  return (
    <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <EventCard key={event.id} announcement={event} now={now} />
      ))}
    </div>
  );
}
