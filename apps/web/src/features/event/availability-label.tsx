import type { EventLifecycleDto } from "@ticket-booking/types";
import { StatusLabel } from "@ticket-booking/ui/components/status-label";

type AvailabilityLabelProps = {
  eventLifecycle?: EventLifecycleDto;
};

export function EventLifeCycleLabel({ eventLifecycle }: AvailabilityLabelProps) {
  if (eventLifecycle == null) return null;

  return (
    <StatusLabel variant={eventLifecycle}>
      <span className="capitalize">{eventLifecycle}</span>
    </StatusLabel>
  );
}
