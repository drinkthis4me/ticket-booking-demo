import Link from "next/link";
import { Button } from "@ticket-booking/ui/components/button";

import { StatusPage } from "@/components/status-page/status-page";
import { routes } from "@/lib/routes";

export function SeatSelectionUnavailable({ message }: { message: string }) {
  return (
    <StatusPage
      code="Seats"
      label="Seat selection"
      title="Seats aren’t available right now."
      description={message}
    >
      <Button asChild size="lg">
        <Link href={routes.events}>Browse events</Link>
      </Button>
    </StatusPage>
  );
}
