import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BookingDetailPage } from "@/features/bookings/components/booking-detail-page";
import { loadBooking } from "@/features/bookings/lib/load-booking";
import { resolveSession } from "@/lib/auth/data-access-layer";
import { bookingHref, signInHref } from "@/lib/routes";

type BookingDetailRouteProps = {
  params: Promise<{ bookingId: string }>;
};

export const metadata: Metadata = {
  title: "Booking details | LiveTickets",
  robots: { index: false, follow: false },
};

export default async function BookingDetailRoutePage({ params }: BookingDetailRouteProps) {
  const { bookingId } = await params;
  const session = await resolveSession();
  if (session.status !== "authenticated") {
    redirect(signInHref(bookingHref(bookingId)));
  }

  const result = await loadBooking(bookingId);
  if (result.status === "not_found") {
    notFound();
  }
  if (result.status === "unavailable") {
    throw new Error(result.message);
  }

  return <BookingDetailPage booking={result.booking} />;
}
