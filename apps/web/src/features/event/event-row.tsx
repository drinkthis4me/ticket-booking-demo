import type { EventSummaryDto } from "@ticket-booking/types";
import Link from "next/link";

import { AvailabilityLabel } from "@/features/event/availability-label";
import { DateStamp } from "@/features/event/date-stamp";
import { MediaFrame } from "@/features/event/media-frame";
import { Price } from "@/features/event/price";
import { formatDateStamp } from "@/lib/format";
import { eventHref } from "@/lib/routes";

type EventRowProps = {
  event: EventSummaryDto;
};

/**
 * One link per row: thumbnail, date stamp, title, venue, availability, and an
 * all-in from-price when one is published. Compact stacks the date under the
 * thumbnail so the title keeps the full text measure; medium and up return to
 * the four-column ledger. The row grows for a two-line title, never clips it.
 * Focus draws an inset ink ring.
 */
export function EventRow({ event }: EventRowProps) {
  const { ticketing, venue } = event;
  const onSaleDate = ticketing.onSaleAt
    ? formatDateStamp(ticketing.onSaleAt, event.timeZone).monthDay
    : undefined;

  return (
    <Link
      href={eventHref(event.slug, event.id)}
      className="group border-ash hover:bg-concrete focus-visible:outline-brand-ink grid min-h-25 grid-cols-[100px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-t focus-visible:outline-2 focus-visible:-outline-offset-2 md:min-h-30 md:grid-cols-[120px_minmax(0,1fr)_120px] md:gap-x-4 md:gap-y-0"
    >
      <div className="col-[1/2] row-[1/5] self-center">
        <div className="w-25 shrink-0 md:w-30">
          <MediaFrame
            src={event.image.src || undefined}
            alt=""
            ratio="thumb"
            sizes="(min-width: 768px) 120px, 100px"
            date={{ startsAt: event.startsAt, timeZone: event.timeZone }}
          />
        </div>
      </div>

      <span className="type-title-1 col-[2/4] row-[1/2] line-clamp-2 min-w-0 group-hover:underline md:col-[2/3]">
        {event.title}
      </span>

      <span className="type-small text-slate col-[2/3] row-[2/3] mt-1 block truncate md:mt-0">
        {venue.name}, {venue.city}
      </span>

      <span className="col-[2/3] row-[3/4]">
        <DateStamp startsAt={event.startsAt} timeZone={event.timeZone} />
      </span>

      <span className="col-[2/3] row-[4/5] mt-0.5 md:col-[2/3] md:mt-0">
        <AvailabilityLabel availability={ticketing.availability} onSaleDate={onSaleDate} />
      </span>

      {ticketing.startingPriceMinor !== undefined ? (
        <span className="col-[3/4] row-[2/5] justify-self-end md:row-[1/5] md:self-center">
          <Price ticketing={ticketing} showFrom showNote />
        </span>
      ) : null}
    </Link>
  );
}
