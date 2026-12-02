import { Skeleton } from "@ticket-booking/ui/components/skeleton";

export function EventDetailSkeleton() {
  return (
    <div
      className="page-container pt-8 pb-24 md:pt-12 md:pb-16"
      data-slot="event-detail-skeleton"
      aria-busy="true"
      aria-label="Loading event"
    >
      <div aria-hidden="true">
        <Skeleton className="h-3 w-72 max-w-full" />

        <div className="grid-12 mt-8 gap-y-8 md:mt-12">
          <div className="col-span-4 md:col-span-8 lg:col-span-7">
            <Skeleton className="aspect-3/2 w-full" />
          </div>

          <div className="col-span-4 md:col-span-8 lg:col-span-5">
            <Skeleton className="h-10 w-4/5" />
            <Skeleton className="mt-4 h-5 w-2/3" />
            <Skeleton className="mt-2 h-5 w-1/2" />
            <Skeleton className="mt-2 h-5 w-40 max-w-full" />
            <Skeleton className="mt-3 h-3 w-1/3" />
            <div className="mt-6 flex items-end gap-6">
              <Skeleton className="h-12 w-32" />
              <Skeleton className="h-8 w-20" />
            </div>
          </div>
        </div>

        <div className="grid-12 mt-12 md:mt-16">
          <div className="col-span-4 space-y-12 md:col-span-8 lg:col-span-12">
            <div>
              <Skeleton className="h-6 w-44" />
              <Skeleton className="mt-4 h-4 w-full max-w-[68ch]" />
              <Skeleton className="mt-2 h-4 w-11/12 max-w-[68ch]" />
            </div>

            <div>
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

            <div>
              <Skeleton className="h-6 w-56" />
              <div className="mt-4">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="border-ash flex h-12 items-center gap-4 border-t">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-4 w-1/3" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
