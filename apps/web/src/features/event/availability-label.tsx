import type { TicketAvailabilityDto } from "@ticket-booking/types";
import { StatusLabel } from "@ticket-booking/ui/components/status-label";

type AvailabilityLabelProps = {
  availability?: TicketAvailabilityDto;
  /** Display-ready on-sale date, e.g. `Feb 1`. Used when not yet on sale. */
  onSaleDate?: string;
};

/** Text-first ticket availability. Sold out stays Slate, never red. */
export function AvailabilityLabel({ availability, onSaleDate }: AvailabilityLabelProps) {
  switch (availability) {
    case undefined:
      return null;
    case "not_available":
      return (
        <StatusLabel variant="not_available">
          {onSaleDate ? `On sale ${onSaleDate}` : "Tickets unavailable"}
        </StatusLabel>
      );
    case "available":
      return <StatusLabel variant="available">Available</StatusLabel>;
    case "low":
      return <StatusLabel variant="low">Low availability</StatusLabel>;
    case "sold_out":
      return <StatusLabel variant="sold_out">Sold out</StatusLabel>;
    case "temporarily_unavailable":
      return <StatusLabel variant="temporarily_unavailable">Temporarily unavailable</StatusLabel>;
  }
}
