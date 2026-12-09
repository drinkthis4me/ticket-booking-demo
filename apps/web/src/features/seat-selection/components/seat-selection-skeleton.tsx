import { Skeleton } from "@ticket-booking/ui/components/skeleton";

export function SeatSelectionSkeleton() {
  return (
    <div
      className="page-container pt-6 pb-24 md:pt-8"
      data-slot="seat-selection-skeleton"
      aria-busy="true"
      aria-label="Loading seat map"
    >
      <div aria-hidden="true">
        <div className="border-ash flex items-center justify-between gap-4 border-b pb-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-40" />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Skeleton className="h-5 w-72 max-w-full" />
            <Skeleton className="mt-2 h-4 w-56 max-w-full" />
            <Skeleton className="mt-4 aspect-4/3 w-full" />
            <div className="mt-3 flex flex-wrap gap-4">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="border-brand-ink border bg-white p-6">
              <Skeleton className="h-5 w-32" />
              <div className="border-ash mt-4 flex gap-3 border-b pb-3">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-16" />
              </div>
              <div className="mt-4 space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
              <div className="border-ash mt-6 border-t pt-4">
                <Skeleton className="h-10 w-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
