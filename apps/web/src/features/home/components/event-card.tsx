import type { EventSummaryDto } from "@ticket-booking/types";
import Link from "next/link";

import { MediaFrame } from "@/features/home/components/media-frame";
import { Price } from "@/features/home/components/price";
import { formatAnnouncementDate } from "@/lib/format";
import { eventHref } from "@/lib/routes";

type EventCardProps = {
  announcement: EventSummaryDto;
  now: Date;
};

/**
 * Borderless editorial card.
 */
export function EventCard({ announcement, now }: EventCardProps) {
  return (
    <Link
      href={eventHref(announcement.slug)}
      className="group focus-visible:outline-brand-ink block focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <MediaFrame
        src={announcement.image.src || undefined}
        alt={announcement.image.alt}
        ratio="card"
        sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
        date={{ startsAt: announcement.startsAt, timeZone: announcement.timeZone }}
      />

      <span className="type-caption text-slate mt-4 block">
        {formatAnnouncementDate(announcement.startsAt, announcement.timeZone, now)}
      </span>
      <span className="type-title-1 mt-1 line-clamp-2 block group-hover:underline">
        {announcement.title}
      </span>
      <span className="type-small text-slate mt-1 block">
        {announcement.venue.name}, {announcement.venue.city}
      </span>
      {announcement.ticketing.startingPriceMinor !== undefined ? (
        <span className="mt-2 block">
          <Price ticketing={announcement.ticketing} />
        </span>
      ) : null}
    </Link>
  );
}
