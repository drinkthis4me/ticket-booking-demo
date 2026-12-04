import { loadEventInventory } from "../lib/load-event-inventory";
import { EventDetailSections } from "./event-detail-sections";

/** Streams section inventory (availability/prices) into the detail page. */
export async function EventSectionsIsland({ eventId }: { eventId: string }) {
  const result = await loadEventInventory(eventId);

  if (result.status !== "ready") {
    return null;
  }

  return (
    <EventDetailSections sections={result.data.sections} currencyCode={result.data.currencyCode} />
  );
}
