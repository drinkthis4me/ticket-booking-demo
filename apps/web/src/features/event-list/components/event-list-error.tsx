import { useRouter } from "next/navigation";
import { Button } from "@ticket-booking/ui/components/button";

interface EventListErrorProps {
  message?: string;
  compact?: boolean;
  onRetry?: () => void;
}

export function EventListError({
  message = "We couldn't load events. Try again.",
  compact = false,
  onRetry,
}: EventListErrorProps) {
  const router = useRouter();

  return (
    <div
      data-slot="event-list-error"
      role="alert"
      className={`border-ash border-t ${compact ? "mt-4 py-6" : "mt-6 py-16"}`}
    >
      <p className="type-title-2">{message}</p>
      <div className="mt-4">
        <Button type="button" variant="secondary" onClick={onRetry ?? (() => router.refresh())}>
          Try again
        </Button>
      </div>
    </div>
  );
}
