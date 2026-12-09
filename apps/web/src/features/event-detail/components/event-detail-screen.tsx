import { Suspense } from "react";
import type { EventDetailDto } from "@ticket-booking/types";

import { EventDetailPage } from "./event-detail-page";
import { EventSectionsIsland } from "./event-detail-sections-island";
import { EventDetailSectionsSkeleton } from "./event-detail-sections-skeleton";

/** Event detail composition: detail content + streamed inventory island. */
export function EventDetailScreen({ event }: { event: EventDetailDto }) {
  return (
    <EventDetailPage
      event={event}
      sections={
        <Suspense fallback={<EventDetailSectionsSkeleton />}>
          <EventSectionsIsland eventId={event.id} eventSlug={event.slug} />
        </Suspense>
      }
    />
  );
}
