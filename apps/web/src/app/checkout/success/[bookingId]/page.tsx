import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BookingConfirmationPage } from "@/features/bookings/components/booking-confirmation-page";
import { loadBooking } from "@/features/bookings/lib/load-booking";
import { resolveSession } from "@/lib/auth/data-access-layer";
import { checkoutSuccessHref, signInHref } from "@/lib/routes";

type CheckoutSuccessRouteProps = {
  params: Promise<{ bookingId: string }>;
};

export const metadata: Metadata = {
  title: "Payment confirmed | LiveTickets",
  robots: { index: false, follow: false },
};

export default async function CheckoutSuccessRoutePage({ params }: CheckoutSuccessRouteProps) {
  const { bookingId } = await params;
  const session = await resolveSession();

  if (session.status !== "authenticated") {
    redirect(signInHref(checkoutSuccessHref(bookingId)));
  }

  const result = await loadBooking(bookingId);
  if (result.status === "not_found") {
    notFound();
  }
  if (result.status === "unavailable") {
    throw new Error(result.message);
  }

  return <BookingConfirmationPage booking={result.booking} email={session.user.email} />;
}
