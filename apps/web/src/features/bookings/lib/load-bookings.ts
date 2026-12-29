import "server-only";

import {
  bookingListSchema,
  type BookingListDto,
  type BookingListQueryDto,
} from "@ticket-booking/types";
import { FetchError } from "ofetch";
import { serverApiRequest } from "@/lib/api/server-http";

export type LoadBookingsResult =
  | { status: "ready"; bookings: BookingListDto }
  | { status: "unavailable"; message: string };

export async function loadBookings(query: BookingListQueryDto): Promise<LoadBookingsResult> {
  try {
    const data = await serverApiRequest<BookingListDto>("/bookings", {
      method: "GET",
      query,
    });
    return { status: "ready", bookings: bookingListSchema.parse(data) };
  } catch (error) {
    if (error instanceof FetchError) {
      const status = error.statusCode ?? error.status;
      if (status === 401 || status === 403) {
        return { status: "unavailable", message: "Sign in to view your tickets." };
      }
    }
    return {
      status: "unavailable",
      message: "We couldn’t load your tickets. Try again.",
    };
  }
}
