import type { Metadata } from "next";
import { Suspense } from "react";

import { BrowseFilterOptionsSlot } from "@/features/event-list/components/browse-filter-options-slot";
import { BrowseResultsIsland } from "@/features/event-list/components/browse-results-island";
import { BrowseSummaryIsland } from "@/features/event-list/components/browse-summary-island";
import { BrowseSummarySkeleton } from "@/features/event-list/components/browse-summary-skeleton";
import { BrowseUrlSync } from "@/features/event-list/components/browse-url-sync";
import { ConnectedSearchField } from "@/features/event-list/components/connected-search-field";
import { ConnectedSortControls } from "@/features/event-list/components/connected-sort-controls";
import { EventFiltersSkeleton } from "@/features/event-list/components/event-filters-skeleton";
import { EventListSkeleton } from "@/features/event-list/components/event-list-skeleton";
import { ListViewToggle } from "@/features/event-list/components/list-view-toggle";
import {
  normalizeBrowseSearchParams,
  type RawBrowseSearchParams,
} from "@/features/event-list/lib/browse-query";
import { BrowseNavigationProvider } from "@/features/event-list/lib/browse-navigation";

export const metadata: Metadata = {
  title: "Events — LiveTickets",
  description:
    "Browse concerts, comedy, theater, sports, and festivals. Tickets sold straight from the box office.",
};

interface EventsPageProps {
  searchParams: Promise<RawBrowseSearchParams>;
}

export default async function EventsPage({ searchParams }: EventsPageProps) {
  const query = normalizeBrowseSearchParams(await searchParams);

  return (
    <BrowseNavigationProvider query={query}>
      <BrowseUrlSync />
      <div data-slot="browse-events" className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        <Suspense fallback={<BrowseSummarySkeleton />}>
          <BrowseSummaryIsland query={query} />
        </Suspense>

        <ConnectedSearchField />

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div className="w-full md:hidden">
            <Suspense fallback={<EventFiltersSkeleton variant="mobile" />}>
              <BrowseFilterOptionsSlot query={query} />
            </Suspense>
          </div>
          <ConnectedSortControls />
          <ListViewToggle />
        </div>

        <div className="mt-8 grid gap-8 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-12">
          <div className="hidden md:block">
            <Suspense fallback={<EventFiltersSkeleton variant="desktop" />}>
              <BrowseFilterOptionsSlot query={query} />
            </Suspense>
          </div>

          <Suspense fallback={<EventListSkeleton count={5} />}>
            <BrowseResultsIsland query={query} />
          </Suspense>
        </div>
      </div>
    </BrowseNavigationProvider>
  );
}
