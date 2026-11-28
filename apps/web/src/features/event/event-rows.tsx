import type { EventSummaryDto } from "@ticket-booking/types";

import { EventRow } from "./event-row";

interface EventRowsProps {
  events: EventSummaryDto[];
}

export function EventRows({ events }: EventRowsProps) {
  return (
    <ul className="border-ash mt-6 flex flex-col gap-4 border-b">
      {events.map((event) => (
        <li key={event.id}>
          <EventRow event={event} />
        </li>
      ))}
    </ul>
  );
}
