import { Skeleton } from "@ticket-booking/ui/components/skeleton";

interface EventFiltersSkeletonProps {
  variant: "desktop" | "mobile";
}

export function EventFiltersSkeleton({ variant }: EventFiltersSkeletonProps) {
  if (variant === "mobile") {
    return <Skeleton className="h-10 w-full" aria-hidden="true" />;
  }

  return (
    <div aria-hidden="true" className="space-y-6">
      <Skeleton className="h-6 w-16" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-10 w-full" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-12" />
        <Skeleton className="h-10 w-full" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-12" />
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
  );
}
