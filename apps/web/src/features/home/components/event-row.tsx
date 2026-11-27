import type { EventSummaryDto } from "@ticket-booking/types";
import Link from "next/link";

import { AvailabilityLabel } from "@/features/home/components/availability-label";
import { DateStamp } from "@/features/home/components/date-stamp";
import { MediaFrame } from "@/features/home/components/media-frame";
import { Price } from "@/features/home/components/price";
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
      href={eventHref(event.slug)}
      className="group border-ash hover:bg-concrete focus-visible:outline-brand-ink grid min-h-20 grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-t focus-visible:outline-2 focus-visible:-outline-offset-2 md:h-22 md:grid-cols-[auto_minmax(0,1fr)_120px] md:gap-x-4 md:gap-y-0"
    >
      <div className="col-[1/2] row-[1/4] flex flex-col items-center gap-1 self-center md:flex-row md:gap-4">
        <div className="w-12 shrink-0 md:w-14">
          <MediaFrame
            src={event.image.src || undefined}
            alt=""
            ratio="thumb"
            sizes="(min-width: 768px) 56px, 48px"
            date={{ startsAt: event.startsAt, timeZone: event.timeZone }}
          />
        </div>
        <DateStamp startsAt={event.startsAt} timeZone={event.timeZone} />
      </div>

      <span className="type-title-1 col-[2/4] row-[1/2] line-clamp-2 min-w-0 group-hover:underline md:col-[2/3]">
        {event.title}
      </span>

      <span className="type-small text-slate col-[2/3] row-[2/3] mt-1 block truncate md:mt-0">
        {venue.name}, {venue.city}
      </span>

      <span className="col-[2/3] row-[3/4] mt-0.5 md:col-[2/3] md:mt-0">
        <AvailabilityLabel availability={ticketing.availability} onSaleDate={onSaleDate} />
      </span>

      {ticketing.startingPriceMinor !== undefined ? (
        <span className="col-[3/4] row-[2/4] justify-self-end md:row-[1/4] md:self-center">
          <Price ticketing={ticketing} showFrom showNote />
        </span>
      ) : null}
    </Link>
  );
}
