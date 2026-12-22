import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { CheckoutPage } from "@/features/checkout/components/checkout-page";
import { loadHold } from "@/features/checkout/lib/load-hold";
import { resolveSession } from "@/lib/auth/data-access-layer";
import { checkoutHoldHref, signInHref } from "@/lib/routes";

type CheckoutRouteProps = {
  params: Promise<{ holdId: string }>;
};

export const metadata: Metadata = {
  title: "Checkout | LiveTickets",
  robots: { index: false, follow: false },
};

export default async function CheckoutRoutePage({ params }: CheckoutRouteProps) {
  const { holdId } = await params;
  const session = await resolveSession();
  if (session.status !== "authenticated") {
    redirect(signInHref(checkoutHoldHref(holdId)));
  }

  const result = await loadHold(holdId);
  if (result.status === "not_found") {
    notFound();
  }
  if (result.status === "unavailable") {
    throw new Error(result.message);
  }

  return <CheckoutPage initialHold={result.hold} />;
}
