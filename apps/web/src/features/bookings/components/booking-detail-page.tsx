import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { BookingDetailDto } from "@ticket-booking/types";
import { Button } from "@ticket-booking/ui/components/button";
import { formatEventDateTime } from "@/lib/format";
import { eventHref, routes } from "@/lib/routes";
import { TicketStub } from "./ticket-stub";
import {
  formatBookedDate,
  formatBookingReference,
  formatBookingTotal,
  formatDoorsTime,
} from "../lib/format-booking";

interface BookingDetailPageProps {
  booking: BookingDetailDto;
}

export function BookingDetailPage({ booking }: BookingDetailPageProps) {
  const orderReference = formatBookingReference(booking.id);
  const eventDateLine = formatEventDateTime(booking.event.startsAt, booking.event.timeZone);
  const venueLine = `${booking.event.venue.name}, ${booking.event.venue.city}`;
  const totalLabel = formatBookingTotal(booking.totalMinor, booking.currencyCode);
  const isCancelled = booking.status === "CANCELLED";

  return (
    <main className="bg-paper min-h-screen" data-slot="booking-detail-page">
      <div className="page-container py-8 md:py-12">
        <Link
          href={routes.tickets}
          className="type-small text-brand-ink inline-flex items-center gap-2 underline-offset-[3px] hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          My tickets
        </Link>

        <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <p className="type-display-2 text-brand-ink">{booking.event.title}</p>
            <p className="type-body text-brand-ink mt-3">{eventDateLine}</p>
            <p className="type-small text-slate mt-2">{venueLine}</p>
          </div>

          <div className="lg:col-span-5 lg:text-right">
            <p className="type-small text-slate tabular">Order {orderReference}</p>
            <p className={`type-small mt-2 ${isCancelled ? "text-signal" : "text-brand-ink"}`}>
              {isCancelled ? "Cancelled" : "Confirmed"}
            </p>
            <p className="type-small text-slate tabular mt-2">
              Booked {formatBookedDate(booking.createdAt, booking.event.timeZone)}
            </p>
          </div>
        </div>

        {/* oxlint-disable jsx-a11y/prefer-tag-over-role */}
        {isCancelled && (
          <div
            className="border-signal mt-6 border border-l-2 bg-white px-4 py-3"
            role="status"
            aria-live="polite"
          >
            <p className="type-small text-brand-ink">
              This booking was cancelled. The original total was {totalLabel}.
            </p>
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-7">
            {booking.seats.map((seat) => (
              <TicketStub
                key={seat.ticketId}
                eventTitle={booking.event.title}
                eventDateLine={eventDateLine}
                venueLine={venueLine}
                orderReference={orderReference}
                sectionName={seat.sectionName}
                rowLabel={seat.rowLabel}
                seatNumber={seat.seatNumber}
                ticketId={seat.ticketId}
                qrPayload={seat.ticket.qrPayload}
                ticketStatus={seat.ticket.status}
                checkedInAt={seat.ticket.checkedInAt}
                timeZone={booking.event.timeZone}
                voided={isCancelled}
              />
            ))}
          </div>

          <aside className="lg:sticky lg:top-20 lg:col-span-5" aria-label="Booking details">
            <div>
              <p className="type-caption text-slate">Event</p>
              <div className="mt-3 space-y-1">
                <p className="type-small text-brand-ink">{eventDateLine}</p>
                {booking.event.doorsAt && (
                  <p className="type-small text-slate">
                    Doors {formatDoorsTime(booking.event.doorsAt, booking.event.timeZone)}
                  </p>
                )}
                <p className="type-small text-brand-ink mt-2">{booking.event.venue.name}</p>
                <p className="type-small text-slate">{booking.event.venue.address}</p>
                <p className="type-small text-slate">{booking.event.venue.city}</p>
              </div>
              <Link
                href={eventHref(booking.event.slug, booking.event.id)}
                className="type-small text-brand-ink mt-3 inline-block underline underline-offset-[3px]"
              >
                View event
              </Link>
            </div>

            <div className="border-ash mt-6 border-t pt-6">
              <p className="type-caption text-slate">Order</p>
              <dl className="mt-3 space-y-2">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="type-small text-slate">Reference</dt>
                  <dd className="type-small text-brand-ink tabular">{orderReference}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="type-small text-slate">Tickets</dt>
                  <dd className="type-small text-brand-ink tabular">{booking.seats.length}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="type-small text-slate">Total</dt>
                  <dd className="type-small text-brand-ink tabular">{totalLabel}</dd>
                </div>
              </dl>
              <p className="type-caption text-slate mt-3">
                Fees are included in the price you saw.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <Button type="button" variant="secondary" className="w-full">
                Add to calendar
              </Button>
              <button
                type="button"
                className="type-small text-brand-ink text-left underline underline-offset-[3px]"
              >
                Email tickets
              </button>
            </div>

            <p className="type-caption text-slate mt-6">
              Need help?{" "}
              <Link
                href={routes.support}
                className="text-brand-ink underline underline-offset-[3px]"
              >
                Contact support
              </Link>
              .
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
