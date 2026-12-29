import Link from "next/link";
import { Button } from "@ticket-booking/ui/components/button";
import { StatusPage } from "@/components/status-page/status-page";
import { routes } from "@/lib/routes";
import { textLinkClassName } from "@/lib/styles";

export default function CheckoutSuccessNotFound() {
  return (
    <main className="bg-paper min-h-screen">
      <StatusPage
        code="404"
        title="This booking isn’t here."
        description="It may have been removed, or you may be signed in to a different account."
      >
        <Button asChild size="lg">
          <Link href={routes.tickets}>My tickets</Link>
        </Button>
        <Link href={routes.events} className={`${textLinkClassName} type-small`}>
          Browse events
        </Link>
      </StatusPage>
    </main>
  );
}
