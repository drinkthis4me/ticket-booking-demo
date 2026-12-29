import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TicketsPage } from "@/features/bookings/components/tickets-page";
import { loadBookings } from "@/features/bookings/lib/load-bookings";
import { resolveSession } from "@/lib/auth/data-access-layer";
import { routes, signInHref } from "@/lib/routes";

export const metadata: Metadata = {
  title: "My tickets | LiveTickets",
  robots: { index: false, follow: false },
};

export default async function TicketsRoutePage() {
  const session = await resolveSession();
  if (session.status !== "authenticated") {
    redirect(signInHref(routes.tickets));
  }

  const result = await loadBookings({ page: 1, pageSize: 10 });

  return (
    <TicketsPage
      initialBookings={result.status === "ready" ? result.bookings : null}
      initialError={result.status === "unavailable" ? result.message : null}
    />
  );
}
