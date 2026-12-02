import type { ReactNode } from "react";
import Link from "next/link";
import type { EventDetailDto } from "@ticket-booking/types";

import { formatVenueCity } from "../lib/format-event-detail";

type FactProps = {
  label: string;
  children: ReactNode;
};

function Fact({ label, children }: FactProps) {
  return (
    <div className="border-ash grid grid-cols-[7rem_minmax(0,1fr)] gap-4 border-b py-3 md:grid-cols-[10rem_minmax(0,1fr)]">
      <dt className="type-caption text-slate">{label}</dt>
      <dd className="type-small text-brand-ink">{children}</dd>
    </div>
  );
}

/** Venue and accessibility facts as a two-column definition list, then fees. */
export function EventDetailFacts({ event }: { event: EventDetailDto }) {
  const { venue } = event;
  const city = formatVenueCity(venue);
  const cityLine = [city, venue.postalCode].filter(Boolean).join(" ");
  const address = [venue.address, cityLine].filter(Boolean).join(", ");

  return (
    <section data-slot="event-detail-facts" aria-labelledby="event-detail-facts-heading">
      <h2 id="event-detail-facts-heading" className="type-title-1">
        Venue and accessibility
      </h2>

      <dl className="border-ash mt-4 border-t">
        <Fact label="Venue">{venue.name}</Fact>
        <Fact label="Address">{address}</Fact>
        {venue.mapUrl ? (
          <Fact label="Map">
            <Link
              href={venue.mapUrl}
              target="_blank"
              rel="noreferrer"
              className="type-small text-brand-ink focus-visible:outline-brand-ink underline decoration-1 underline-offset-[3px] hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Get directions
            </Link>
          </Fact>
        ) : null}
        {venue.transitNote ? <Fact label="Transit">{venue.transitNote}</Fact> : null}
        {venue.accessibilityContact ? (
          <Fact label="Accessibility">{venue.accessibilityContact}</Fact>
        ) : null}
        {venue.capacity !== undefined ? (
          <Fact label="Capacity">{venue.capacity.toLocaleString("en-US")}</Fact>
        ) : null}
      </dl>
    </section>
  );
}
