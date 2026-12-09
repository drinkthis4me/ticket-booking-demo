"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@ticket-booking/ui/components/button";

import { StatusPage } from "@/components/status-page/status-page";
import { routes } from "@/lib/routes";

type SeatSelectionErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function SeatSelectionError({ error, retry }: SeatSelectionErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      code="500"
      label="Something went wrong"
      title="We couldn’t load the seat map."
      description="Something unexpected happened. Try again, or browse current events to find your next night out."
    >
      <Button asChild size="lg">
        <Link href={routes.events}>Browse events</Link>
      </Button>
      <Button type="button" variant="tertiary" onClick={() => retry()}>
        Try again
      </Button>
    </StatusPage>
  );
}
