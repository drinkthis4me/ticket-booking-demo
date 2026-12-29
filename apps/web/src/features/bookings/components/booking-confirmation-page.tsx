import Link from "next/link";
import type { BookingDetailDto } from "@ticket-booking/types";
import { Button } from "@ticket-booking/ui/components/button";
import { formatEventDateTime } from "@/lib/format";
import { routes } from "@/lib/routes";
import { TicketStub } from "./ticket-stub";
import { formatBookingReference, formatBookingTotal } from "../lib/format-booking";

interface BookingConfirmationPageProps {
  booking: BookingDetailDto;
  email: string;
}

export function BookingConfirmationPage({ booking, email }: BookingConfirmationPageProps) {
  const orderReference = formatBookingReference(booking.id);
  const eventDateLine = formatEventDateTime(booking.event.startsAt, booking.event.timeZone);
  const venueLine = `${booking.event.venue.name}, ${booking.event.venue.city}`;
  const totalLabel = formatBookingTotal(booking.totalMinor, booking.currencyCode);

  return (
    <main className="bg-paper min-h-screen" data-slot="booking-confirmation-page">
      <div className="page-container py-8 md:py-12">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <p className="type-display-2 text-brand-ink">You’re in.</p>
            <p className="type-caption text-slate mt-3">
              Demo booking recorded. No payment was taken.
            </p>
            <p className="type-body text-brand-ink mt-4 max-w-[52ch]">
              Tickets are in your account and on the way to {email}.
            </p>

            <div className="mt-8 space-y-6">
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
                />
              ))}
            </div>
          </div>

          <aside className="lg:col-span-5" aria-label="Order actions">
            <div className="border-ash border bg-white p-6">
              <p className="type-caption text-slate">Order {orderReference}</p>
              <p className="type-title-2 text-brand-ink mt-2">{booking.event.venue.name}</p>
              <p className="type-small text-slate mt-1">{booking.event.venue.address}</p>
              <p className="type-small text-slate">{booking.event.venue.city}</p>

              <div className="mt-6 flex flex-col gap-3">
                <Button asChild className="w-full">
                  <Link href={routes.tickets}>View my tickets</Link>
                </Button>
                <Button type="button" variant="secondary" className="w-full">
                  Add to calendar
                </Button>
                <Button
                  type="button"
                  className="type-small text-brand-ink text-left underline underline-offset-[3px]"
                >
                  Email tickets
                </Button>
              </div>

              <div className="border-ash mt-6 border-t pt-4">
                <p className="type-small text-brand-ink tabular">Order {orderReference}</p>
                <p className="type-small text-brand-ink tabular mt-2">{totalLabel} total</p>
                <p className="type-caption text-slate mt-2">
                  Fees are included in the price you saw.
                </p>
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
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
