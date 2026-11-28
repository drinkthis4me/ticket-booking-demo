import { Skeleton } from "@ticket-booking/ui/components/skeleton";

import { EventListSkeleton } from "./components/event-list-skeleton";

/** Shell reserved for the initial hard load only. */
export function BrowseEventsSkeleton() {
  return (
    <div data-slot="browse-events-skeleton" className="mx-auto max-w-7xl px-4 py-8 md:px-8">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="mt-3 h-4 w-80" />

      <div className="mt-8 flex max-w-2xl gap-2">
        <Skeleton className="h-12 flex-1" />
        <Skeleton className="h-12 w-24" />
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-12">
        <div className="hidden space-y-6 md:block">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
        <EventListSkeleton count={5} />
      </div>
    </div>
  );
}
