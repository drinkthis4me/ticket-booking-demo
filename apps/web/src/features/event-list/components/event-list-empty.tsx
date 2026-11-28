import Link from "next/link";
import { Button } from "@ticket-booking/ui/components/button";

interface EventListEmptyProps {
  allEventsHerf: string;
}

export function EventListEmpty({ allEventsHerf }: EventListEmptyProps) {
  return (
    <div data-slot="event-list-empty" className="border-ash mt-6 border-t py-16">
      <p className="type-display-3">No events match those filters. Try a different city or date.</p>
      <div className="mt-6 flex flex-wrap gap-4">
        <Button asChild>
          <Link href={allEventsHerf}>Browse all events</Link>
        </Button>
      </div>
    </div>
  );
}
