import type { Metadata } from "next";
import { Suspense } from "react";
import { BrowseEvents } from "@/features/event-list/browse-events";
import { BrowseEventsSkeleton } from "@/features/event-list/browse-events-skeleton";

export const metadata: Metadata = {
  title: "Events — LiveTickets",
  description:
    "Browse concerts, comedy, theater, sports, and festivals. Tickets sold straight from the box office.",
};

interface EventsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default function EventsPage({ searchParams }: EventsPageProps) {
  return (
    <Suspense fallback={<BrowseEventsSkeleton />}>
      <BrowseEvents searchParams={searchParams} />
    </Suspense>
  );
}
