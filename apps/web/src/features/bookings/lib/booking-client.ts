"use client";

import {
  bookingDetailSchema,
  bookingListSchema,
  type BookingListQueryDto,
} from "@ticket-booking/types";
import { clientApiRequest } from "@/lib/api/client-http";

export async function getBookings(query: BookingListQueryDto) {
  const data = await clientApiRequest("/bookings", {
    method: "GET",
    query,
  });
  return bookingListSchema.parse(data);
}

export async function getBooking(bookingId: string) {
  const data = await clientApiRequest(`/bookings/${bookingId}`, {
    method: "GET",
  });
  return bookingDetailSchema.parse(data);
}
