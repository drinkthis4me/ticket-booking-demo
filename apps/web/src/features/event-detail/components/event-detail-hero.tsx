import type { EventDetailDto } from "@ticket-booking/types";
import { Button } from "@ticket-booking/ui/components/button";

import { AvailabilityLabel } from "@/features/event/availability-label";
import { MediaFrame } from "@/features/event/media-frame";
import { formatDateStamp } from "@/lib/format";

import {
  formatDetailDate,
  formatDoorAndAgeLine,
  formatSaleDate,
  formatVenueCity,
} from "../lib/format-event-detail";
import { EventDetailCta } from "./event-detail-cta";

/** 3:2 media at left, event facts and the primary action at right. */
export function EventDetailHero({ event }: { event: EventDetailDto }) {
  const { ticketing } = event;
  const onSaleDate = ticketing.onSaleAt
    ? formatDateStamp(ticketing.onSaleAt, event.timeZone).monthDay
    : undefined;
  const isCancelledOrPostponed =
    event.eventLifecycle === "cancelled" || event.eventLifecycle === "postponed";
  const showAvailability =
    !isCancelledOrPostponed &&
    (ticketing.availability === "low" ||
      ticketing.availability === "sold_out" ||
      ticketing.availability === "temporarily_unavailable");
  const showOnSale =
    !isCancelledOrPostponed &&
    ticketing.availability === "not_available" &&
    ticketing.onSaleAt !== undefined;

  return (
    <div className="grid-12 gap-y-8">
      <div className="col-span-4 md:col-span-8 lg:col-span-7" data-slot="event-detail-media">
        <MediaFrame
          src={event.images.cover.src || undefined}
          alt={event.images.cover.alt}
          ratio="detail"
          sizes="(min-width: 1024px) 58vw, (min-width: 768px) 66vw, 100vw"
          date={{ startsAt: event.startsAt, timeZone: event.timeZone }}
          preload
          loading="eager"
        />
      </div>

      <div className="col-span-4 md:col-span-8 lg:col-span-5" data-slot="event-detail-summary">
        <h1 className="type-display-2">{event.title}</h1>

        {event.subtitle ? <p className="type-body-lg text-slate mt-2">{event.subtitle}</p> : null}

        <p className="type-body-lg text-brand-ink mt-4">
          {formatDetailDate(event.startsAt, event.timeZone)}
        </p>
        <p className="type-body-lg text-brand-ink mt-1">{event.venue.name}</p>
        <p className="type-body-lg text-brand-ink">{formatVenueCity(event.venue)}</p>

        <p className="type-small text-slate mt-2">{formatDoorAndAgeLine(event)}</p>

        {showAvailability ? (
          <p className="mt-2">
            <AvailabilityLabel availability={ticketing.availability} onSaleDate={onSaleDate} />
          </p>
        ) : null}

        {showOnSale && ticketing.onSaleAt ? (
          <p className="type-small text-slate mt-2">
            On sale {formatSaleDate(ticketing.onSaleAt, event.timeZone)}
          </p>
        ) : null}

        {event.eventLifecycle === "ended" ? (
          <p className="type-small text-slate mt-2">This event has ended.</p>
        ) : null}

        <div className="mt-6 hidden md:block">
          <EventDetailCta event={event} />
        </div>

        <div className="mt-4">
          <Button type="button" variant="tertiary" size="sm" data-slot="view-venue-action">
            View venue
          </Button>
        </div>
      </div>
    </div>
  );
}
