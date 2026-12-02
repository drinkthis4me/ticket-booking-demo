import Link from "next/link";
import { Button } from "@ticket-booking/ui/components/button";

import { StatusPage } from "@/components/status-page/status-page";
import { routes } from "@/lib/routes";
import { textLinkClassName } from "@/lib/styles";

/** 404 for a missing or unparseable event segment. */
export default function EventNotFound() {
  return (
    <StatusPage
      code="404"
      title="This event isn’t here."
      description="The event may have been removed or the link is out of date. Browse current events to find your next night out."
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
