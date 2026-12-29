import "server-only";

import { bookingDetailSchema, type BookingDetailDto } from "@ticket-booking/types";
import { FetchError } from "ofetch";
import { serverApiRequest } from "@/lib/api/server-http";

export type LoadBookingResult =
  | { status: "ready"; booking: BookingDetailDto }
  | { status: "not_found" }
  | { status: "unavailable"; message: string };

export async function loadBooking(bookingId: string): Promise<LoadBookingResult> {
  try {
    const data = await serverApiRequest<BookingDetailDto>(`/bookings/${bookingId}`, {
      method: "GET",
    });
    return { status: "ready", booking: bookingDetailSchema.parse(data) };
  } catch (error) {
    if (error instanceof FetchError) {
      const status = error.statusCode ?? error.status;
      if (status === 404 || status === 401 || status === 403) {
        return { status: "not_found" };
      }
    }
    return {
      status: "unavailable",
      message: "We couldn’t load this booking. Try again.",
    };
  }
}
