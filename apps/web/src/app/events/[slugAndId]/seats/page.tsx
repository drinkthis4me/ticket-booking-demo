import type { Metadata } from "next";
import { Suspense } from "react";

import { SeatSelectionRoute } from "@/features/seat-selection/components/seat-selection-route";
import { SeatSelectionSkeleton } from "@/features/seat-selection/components/seat-selection-skeleton";
import { loadSeatMap } from "@/features/seat-selection/lib/load-seat-map";
import { parseEventSlugAndId } from "@/features/event-detail/lib/parse-event-slug-and-id";

type SeatSelectionPageProps = {
  params: Promise<{ slugAndId: string }>;
};

export async function generateMetadata({ params }: SeatSelectionPageProps): Promise<Metadata> {
  const { slugAndId } = await params;
  const parsed = parseEventSlugAndId(slugAndId);

  if (!parsed) {
    return { title: "Event not found — LiveTickets" };
  }

  const result = await loadSeatMap(parsed.id);
  if (result.status !== "ready") {
    return { title: "Select seats — LiveTickets" };
  }

  return {
    title: `Select seats — ${result.data.event.title} — LiveTickets`,
    description: `Choose seats for ${result.data.event.title} at ${result.data.event.venue.name}.`,
  };
}

export default function SeatSelectionRoutePage({ params }: SeatSelectionPageProps) {
  return (
    <Suspense fallback={<SeatSelectionSkeleton />}>
      <SeatSelectionRoute params={params} />
    </Suspense>
  );
}
