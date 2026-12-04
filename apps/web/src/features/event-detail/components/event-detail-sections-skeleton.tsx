import { Skeleton } from "@ticket-booking/ui/components/skeleton";

export function EventDetailSectionsSkeleton() {
  return (
    <section
      data-slot="event-detail-sections-skeleton"
      aria-busy="true"
      aria-label="Loading sections"
    >
      <div aria-hidden="true">
        <Skeleton className="h-6 w-52" />
        <div className="mt-4">
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="border-ash flex h-14 items-center justify-between gap-4 border-t"
            >
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="hidden h-4 w-24 md:block" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
