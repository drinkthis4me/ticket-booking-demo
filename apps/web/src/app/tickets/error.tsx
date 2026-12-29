"use client";

import Link from "next/link";
import { Button } from "@ticket-booking/ui/components/button";
import { StatusPage } from "@/components/status-page/status-page";
import { routes } from "@/lib/routes";
import { textLinkClassName } from "@/lib/styles";

export default function TicketsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="bg-paper min-h-screen">
      <StatusPage
        code="Error"
        label="Something went wrong"
        title="We couldn’t load your tickets."
        description="Check your connection and try again."
      >
        <Button size="lg" onClick={reset}>
          Try again
        </Button>
        <Link href={routes.events} className={`${textLinkClassName} type-small`}>
          Browse events
        </Link>
      </StatusPage>
    </main>
  );
}
