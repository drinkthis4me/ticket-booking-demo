import { eventSeatsHref } from "@/lib/routes";

import { loadEventInventory } from "../lib/load-event-inventory";
import { EventDetailSections } from "./event-detail-sections";

type EventSectionsIslandProps = {
  eventId: string;
  eventSlug: string;
};

/** Streams section inventory (availability/prices) into the detail page. */
export async function EventSectionsIsland({ eventId, eventSlug }: EventSectionsIslandProps) {
  const result = await loadEventInventory(eventId);

  if (result.status !== "ready") {
    return null;
  }

  return (
    <EventDetailSections
      sections={result.data.sections}
      currencyCode={result.data.currencyCode}
      seatsHref={eventSeatsHref(eventSlug, eventId)}
    />
  );
}
