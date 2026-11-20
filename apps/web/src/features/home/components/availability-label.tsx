import { StatusLabel } from "@ticket-booking/ui/components/status-label";

import type { EventAvailability } from "@/features/home/lib/catalog";

type AvailabilityLabelProps = {
  availability?: EventAvailability;
};

/**
 * Text-first availability. Low availability uses Signal Ink; sold out uses
 * Slate, never red.
 */
export function AvailabilityLabel({ availability }: AvailabilityLabelProps) {
  if (!availability) {
    return null;
  }

  if (availability === "sold-out") {
    return <StatusLabel variant="sold-out">Sold out</StatusLabel>;
  }

  return <StatusLabel variant="low">Low availability</StatusLabel>;
}
