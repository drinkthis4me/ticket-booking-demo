import Link from "next/link";

import { AvailabilityLabel } from "@/features/home/components/availability-label";
import { DateStamp } from "@/features/home/components/date-stamp";
import { MediaFrame } from "@/features/home/components/media-frame";
import { Price } from "@/features/home/components/price";
import type { EventSummary } from "@/features/home/lib/catalog";
import { eventHref } from "@/lib/routes";

type EventRowProps = {
  event: EventSummary;
};

/**
 * One link per row: thumbnail, date stamp, title, venue, availability, and an
 * all-in from-price. Hover is Concrete plus a title underline; focus is an
 * inset ink ring.
 */
export function EventRow({ event }: EventRowProps) {
  return (
    <Link
      href={eventHref(event.slug)}
      className="group border-ash hover:bg-concrete focus-visible:outline-brand-ink grid h-20 grid-cols-[48px_48px_1fr_auto] items-center gap-3 border-t focus-visible:outline-2 focus-visible:-outline-offset-2 md:h-22 md:grid-cols-[56px_64px_1fr_120px] md:gap-4"
    >
      <MediaFrame
        src={event.image?.src}
        alt=""
        ratio="thumb"
        sizes="(min-width: 768px) 56px, 48px"
        date={{ startsAt: event.startsAt, timeZone: event.timeZone }}
      />

      <DateStamp startsAt={event.startsAt} timeZone={event.timeZone} />

      <span className="min-w-0">
        <span className="type-title-1 line-clamp-2 block group-hover:underline">{event.title}</span>
        <span className="type-small text-slate mt-1 block truncate">
          {event.venue}, {event.city}
        </span>
        <span className="mt-0.5 block">
          <AvailabilityLabel availability={event.availability} />
        </span>
      </span>

      <span className="justify-self-end">
        <Price amountMinor={event.priceFromMinor} currency={event.currency} showFrom showNote />
      </span>
    </Link>
  );
}
