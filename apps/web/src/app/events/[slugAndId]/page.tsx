import type { Metadata } from "next";
import { Suspense } from "react";

import { EventDetailRoute } from "@/features/event-detail/components/event-detail-route";
import { EventDetailSkeleton } from "@/features/event-detail/components/event-detail-skeleton";
import { eventMetaDescription } from "@/features/event-detail/lib/format-event-detail";
import { loadEventDetail } from "@/features/event-detail/lib/load-event-detail";
import { parseEventSlugAndId } from "@/features/event-detail/lib/parse-event-slug-and-id";

type EventDetailPageProps = {
  params: Promise<{ slugAndId: string }>;
};

export async function generateMetadata({ params }: EventDetailPageProps): Promise<Metadata> {
  const { slugAndId } = await params;
  const parsed = parseEventSlugAndId(slugAndId);

  if (!parsed) {
    return { title: "Event not found — LiveTickets" };
  }

  const result = await loadEventDetail(parsed.id);

  if (result.status !== "ready") {
    return { title: "Event not found — LiveTickets" };
  }

  return {
    title: `${result.data.title} — LiveTickets`,
    description: eventMetaDescription(result.data),
  };
}

export default function EventDetailRoutePage({ params }: EventDetailPageProps) {
  return (
    <Suspense fallback={<EventDetailSkeleton />}>
      <EventDetailRoute params={params} />
    </Suspense>
  );
}
