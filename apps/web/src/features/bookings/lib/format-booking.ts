import type { BookingDetailSeatDto } from "@ticket-booking/types";
import { formatPrice } from "@/lib/format";

export function formatBookingReference(id: string) {
  return `LT-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

export function formatBookingTotal(minor: number, currencyCode: string) {
  return formatPrice(minor, currencyCode, { alwaysShowCents: true });
}

export function formatSeatValue(
  seat: Pick<BookingDetailSeatDto, "sectionName" | "rowLabel" | "seatNumber">,
) {
  return {
    section: seat.sectionName,
    row: seat.rowLabel,
    seat: String(seat.seatNumber),
  };
}

export function formatTicketLabel(ticketId: string) {
  return `Ticket ${ticketId.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

export function formatScannedAt(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatBookedDate(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatDoorsTime(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}
