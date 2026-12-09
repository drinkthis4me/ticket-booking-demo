import { notFound, redirect } from "next/navigation";

import { eventSeatsHref } from "@/lib/routes";
import { parseEventSlugAndId } from "@/features/event-detail/lib/parse-event-slug-and-id";

import { loadSeatMap } from "../lib/load-seat-map";
import { SeatSelectionPage } from "./seat-selection-page";
import { SeatSelectionUnavailable } from "./seat-selection-unavailable";

interface SeatSelectionRouteProps {
  params: Promise<{ slugAndId: string }>;
}

export async function SeatSelectionRoute({ params }: SeatSelectionRouteProps) {
  const { slugAndId } = await params;
  const parsed = parseEventSlugAndId(slugAndId);

  if (!parsed) {
    notFound();
  }

  const result = await loadSeatMap(parsed.id);

  if (result.status === "not_found") {
    notFound();
  }

  if (result.status !== "ready") {
    return <SeatSelectionUnavailable message={result.message} />;
  }

  if (parsed.slug !== result.data.event.slug) {
    redirect(eventSeatsHref(result.data.event.slug, result.data.event.id));
  }

  return <SeatSelectionPage seatMap={result.data} />;
}
