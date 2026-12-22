import type { HoldDetailSeatDto } from "@ticket-booking/types";
import { formatPrice } from "@/lib/format";

export function formatCheckoutTotal(minor: number, currencyCode: string) {
  return formatPrice(minor, currencyCode, { alwaysShowCents: true });
}

export function formatSeatLine(seat: HoldDetailSeatDto) {
  return `${seat.sectionName}  Row ${seat.rowLabel}  Seat ${seat.seatNumber}`;
}

export function formatSeatSummary(seats: HoldDetailSeatDto[]) {
  // Group by section+row for compact display like "Balcony C  Row C  Seats 4, 5"
  const groups = new Map<
    string,
    { sectionName: string; rowLabel: string; seatNumbers: number[] }
  >();
  for (const seat of seats) {
    const key = `${seat.sectionName}__${seat.rowLabel}`;
    const group = groups.get(key);
    if (group) {
      group.seatNumbers.push(seat.seatNumber);
    } else {
      groups.set(key, {
        sectionName: seat.sectionName,
        rowLabel: seat.rowLabel,
        seatNumbers: [seat.seatNumber],
      });
    }
  }

  return [...groups.values()].map((group) => {
    const numbers = [...group.seatNumbers].sort((a, b) => a - b);
    const label = numbers.length === 1 ? "Seat" : "Seats";
    return `${group.sectionName}  Row ${group.rowLabel}  ${label} ${numbers.join(", ")}`;
  });
}
