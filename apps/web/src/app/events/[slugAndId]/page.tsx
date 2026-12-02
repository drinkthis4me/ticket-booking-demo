import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";

import { EventDetailPage } from "@/features/event-detail/components/event-detail-page";
import { EventDetailSkeleton } from "@/features/event-detail/components/event-detail-skeleton";
import { eventMetaDescription } from "@/features/event-detail/lib/format-event-detail";
import { loadEventDetail } from "@/features/event-detail/lib/load-event-detail";
import { parseEventSlugAndId } from "@/features/event-detail/lib/parse-event-slug-and-id";
import { eventHref } from "@/lib/routes";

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

  if (result.status === "not_found") {
    return { title: "Event not found — LiveTickets" };
  }

  return {
    title: `${result.data.title} — LiveTickets`,
    description: eventMetaDescription(result.data),
  };
}

async function EventDetailRouteContent({ params }: EventDetailPageProps) {
  const { slugAndId } = await params;
  const parsed = parseEventSlugAndId(slugAndId);

  if (!parsed) {
    notFound();
  }

  const result = await loadEventDetail(parsed.id);

  if (result.status === "not_found") {
    notFound();
  }

  if (parsed.slug !== result.data.slug) {
    redirect(eventHref(result.data.slug, result.data.id));
  }

  return <EventDetailPage event={result.data} />;
}

export default function EventDetailRoute({ params }: EventDetailPageProps) {
  return (
    <Suspense fallback={<EventDetailSkeleton />}>
      <EventDetailRouteContent params={params} />
    </Suspense>
  );
}
