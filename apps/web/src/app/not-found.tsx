import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@ticket-booking/ui/components/button";

import { StatusPage } from "@/components/status-page/status-page";
import { routes } from "@/lib/routes";
import { textLinkClassName } from "@/lib/styles";

export const metadata: Metadata = {
  title: "Page not found | LiveTickets",
  description: "The page you requested isn’t available. Browse current events on LiveTickets.",
};

/** Root 404: handled inside the normal layout, so header, footer, and session stay intact. */
export default function NotFound() {
  return (
    <StatusPage
      code="404"
      title="This page isn’t here."
      description="The link may be out of date. Browse current events to find your next night out."
    >
      <Button asChild size="lg">
        <Link href={routes.events}>Browse events</Link>
      </Button>
      <Link href={routes.home} className={`${textLinkClassName} type-small`}>
        Go home
      </Link>
    </StatusPage>
  );
}
