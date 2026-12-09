import type { SeatMapEventDto } from "@ticket-booking/types";

import { formatEventDateTime } from "@/lib/format";

interface SeatSelectionHeaderProps {
  event: SeatMapEventDto;
}

export function SeatSelectionHeader({ event }: SeatSelectionHeaderProps) {
  return (
    <header data-slot="seat-selection-header" className="border-ash border-b pb-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="">
          <p className="type-title-2 text-brand-ink">{event.title}</p>
          <p className="type-small text-slate mt-1">
            {event.venue.name}
            <span className="text-ash mx-2">/</span>
            <span className="tabular">{formatEventDateTime(event.startsAt, event.timeZone)}</span>
          </p>
        </div>

        <p className="type-small text-slate" aria-label="Checkout steps">
          <span className="border-brand-ink text-brand-ink border-b-2 pb-1">1 Seats</span>
          <span className="text-ash mx-2">/</span>
          <span aria-disabled="true">2 Payment</span>
        </p>
      </div>
    </header>
  );
}
