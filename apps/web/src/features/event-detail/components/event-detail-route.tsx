import { notFound, redirect } from "next/navigation";

import { eventHref } from "@/lib/routes";

import { loadEventDetail } from "../lib/load-event-detail";
import { parseEventSlugAndId } from "../lib/parse-event-slug-and-id";
import { EventDetailScreen } from "./event-detail-screen";

type EventDetailRouteProps = {
  params: Promise<{ slugAndId: string }>;
};

export async function EventDetailRoute({ params }: EventDetailRouteProps) {
  const { slugAndId } = await params;
  const parsed = parseEventSlugAndId(slugAndId);

  if (!parsed) {
    notFound();
  }

  const result = await loadEventDetail(parsed.id);

  if (result.status !== "ready") {
    notFound();
  }

  if (parsed.slug !== result.data.slug) {
    redirect(eventHref(result.data.slug, result.data.id));
  }

  return <EventDetailScreen event={result.data} />;
}
