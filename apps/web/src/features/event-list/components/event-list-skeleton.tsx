"use client";

import { Skeleton } from "@ticket-booking/ui/components/skeleton";

import { useEventView } from "../lib/event-view-store";

interface EventListSkeletonProps {
  count?: number;
}

export function EventListSkeleton({ count = 20 }: EventListSkeletonProps) {
  const view = useEventView();

  return (
    <div
      data-slot="event-list-skeleton"
      data-view={view}
      aria-busy="true"
      aria-label="Loading events"
    >
      {view === "list" ? (
        <ul className="border-ash mt-6 flex flex-col gap-4 border-b" aria-hidden="true">
          {Array.from({ length: count }, (_, index) => (
            <li
              key={index}
              className="border-ash flex min-h-25 items-center gap-3 border-t md:min-h-30"
            >
              <Skeleton className="h-25 w-25 shrink-0 md:h-30 md:w-30" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="hidden h-5 w-16 shrink-0 md:block" />
            </li>
          ))}
        </ul>
      ) : (
        <div
          className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3"
          aria-hidden="true"
        >
          {Array.from({ length: count }, (_, index) => (
            <div key={index}>
              <Skeleton className="aspect-video w-full" />
              <div className="mt-4 flex flex-col gap-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
