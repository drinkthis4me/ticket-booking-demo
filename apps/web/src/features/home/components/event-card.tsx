import Link from "next/link";

import { MediaFrame } from "@/features/home/components/media-frame";
import type { Announcement } from "@/features/home/lib/catalog";
import { formatAnnouncementDate, formatDateStamp, formatPrice } from "@/lib/format";
import { eventHref } from "@/lib/routes";

type EventCardProps = {
  announcement: Announcement;
};

/**
 * Borderless editorial card. Shows the published price when there is one and
 * the on-sale date otherwise. Hover changes only the title underline.
 */
export function EventCard({ announcement }: EventCardProps) {
  const priceFromMinor = announcement.priceFromMinor;
  const onSale = announcement.onSaleAt
    ? formatDateStamp(announcement.onSaleAt, announcement.timeZone).monthDay
    : undefined;

  return (
    <Link
      href={eventHref(announcement.slug)}
      className="group focus-visible:outline-brand-ink block focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <MediaFrame
        src={announcement.image?.src}
        alt={announcement.image?.alt ?? ""}
        ratio="card"
        sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
        date={{ startsAt: announcement.startsAt, timeZone: announcement.timeZone }}
      />

      <span className="type-caption text-slate mt-4 block">
        {formatAnnouncementDate(announcement.startsAt, announcement.timeZone)}
      </span>
      <span className="type-title-1 mt-1 line-clamp-2 block group-hover:underline">
        {announcement.title}
      </span>
      <span className="type-small text-slate mt-1 block">
        {announcement.venue}, {announcement.city}
      </span>
      <span className="mt-2 block">
        {priceFromMinor !== undefined ? (
          <span className="tabular text-brand-ink text-base font-semibold">
            {formatPrice(priceFromMinor, announcement.currency)}
          </span>
        ) : onSale ? (
          <span className="type-caption text-slate">On sale {onSale}</span>
        ) : null}
      </span>
    </Link>
  );
}
