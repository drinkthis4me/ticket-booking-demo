import { Skeleton } from "@ticket-booking/ui/components/skeleton";

export function BrowseSummarySkeleton() {
  return (
    <div aria-hidden="true" className="mb-6">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="mt-2 h-4 w-32" />
    </div>
  );
}
