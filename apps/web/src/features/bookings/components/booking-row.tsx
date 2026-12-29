import Link from "next/link";
import type { BookingListItemDto } from "@ticket-booking/types";
import { formatDateStamp } from "@/lib/format";
import { bookingHref } from "@/lib/routes";
import { formatBookingReference } from "../lib/format-booking";

interface BookingRowProps {
  booking: BookingListItemDto;
}

function statusLabel(status: BookingListItemDto["status"], startsAt: string) {
  if (status === "CANCELLED") {
    return { label: "Cancelled", className: "text-signal" };
  }

  const isPast = new Date(startsAt).getTime() < Date.now();
  if (isPast) {
    return { label: "Past", className: "text-slate" };
  }

  return { label: "Confirmed", className: "text-brand-ink" };
}

export function BookingRow({ booking }: BookingRowProps) {
  const stamp = formatDateStamp(booking.event.startsAt, booking.event.timeZone);
  const reference = formatBookingReference(booking.id);
  const status = statusLabel(booking.status, booking.event.startsAt);
  const ticketLabel = booking.ticketCount === 1 ? "ticket" : "tickets";

  return (
    <Link
      href={bookingHref(booking.id)}
      className="group hover:bg-concrete focus-visible:outline-brand-ink grid min-h-20 grid-cols-[3.5rem_minmax(0,1fr)_auto] gap-4 px-1 py-4 focus-visible:outline-2 focus-visible:-outline-offset-2 md:min-h-22 md:grid-cols-[4rem_minmax(0,1fr)_auto]"
    >
      <div className="pt-0.5" aria-hidden="true">
        <p className="type-caption text-slate tabular">{stamp.weekday}</p>
        <p className="type-caption text-slate tabular mt-1">{stamp.monthDay}</p>
      </div>

      <div className="min-w-0">
        <p className="type-title-1 text-brand-ink line-clamp-2 underline-offset-[3px] group-hover:underline">
          {booking.event.title}
        </p>
        <p className="type-small text-slate mt-1 truncate">
          {booking.event.venueName}, {booking.event.city}
        </p>
        <p className="type-caption text-slate tabular mt-2">
          {booking.ticketCount} {ticketLabel}, {reference}
        </p>
        <p className={`type-caption mt-2 md:hidden ${status.className}`}>{status.label}</p>
      </div>

      <div className="flex flex-col items-end justify-between gap-2 text-right">
        <p className={`type-caption hidden md:block ${status.className}`}>{status.label}</p>
        <p className="type-small text-brand-ink underline underline-offset-[3px]">View tickets</p>
      </div>
    </Link>
  );
}
