import type { SeatDto, SeatMapDto } from "@ticket-booking/types";
import { Button } from "@ticket-booking/ui/components/button";

import { formatPrice } from "@/lib/format";

interface SeatListViewProps {
  seatMap: SeatMapDto;
  selectedEventSeatIds: Set<string>;
  focusedPriceTierId: string | null;
  onToggleSeat: (seat: SeatDto, section: { id: string; name: string }) => void;
}

interface SeatRow {
  seat: SeatDto;
  section: { id: string; name: string };
}

function availabilityLabel(availability: SeatDto["availability"]): string {
  switch (availability) {
    case "available":
      return "Available";
    case "held":
      return "On hold";
    case "sold":
      return "Sold";
    case "not_for_sale":
      return "Not for sale";
  }
}

export function SeatListView({
  seatMap,
  selectedEventSeatIds,
  focusedPriceTierId,
  onToggleSeat,
}: SeatListViewProps) {
  const rowsByTier = new Map<string, SeatRow[]>();
  const untiered: SeatRow[] = [];

  for (const section of seatMap.sections) {
    for (const seat of section.seats) {
      const row = { seat, section: { id: section.id, name: section.name } };
      if (!seat.priceTierId) {
        untiered.push(row);
        continue;
      }
      const list = rowsByTier.get(seat.priceTierId);
      if (list) list.push(row);
      else rowsByTier.set(seat.priceTierId, [row]);
    }
  }

  const groups = [
    ...[...seatMap.priceTiers]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((tier) => ({
        key: tier.id,
        label: tier.name,
        price: formatPrice(tier.priceMinor, tier.currencyCode),
        priceTierId: tier.id as string | null,
        rows: rowsByTier.get(tier.id) ?? [],
      })),
    ...(untiered.length > 0
      ? [{ key: "untiered", label: "Other seats", price: "—", priceTierId: null, rows: untiered }]
      : []),
  ].filter((group) => group.rows.length > 0);

  return (
    <div data-slot="seat-list-view" className="border-ash border bg-white">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">Seat list view grouped by price tier</caption>
          <thead>
            <tr className="border-ash border-b">
              <th className="type-caption text-slate px-3 py-2 font-medium">Section</th>
              <th className="type-caption text-slate px-3 py-2 font-medium">Row</th>
              <th className="type-caption text-slate px-3 py-2 font-medium">Seat</th>
              <th className="type-caption text-slate px-3 py-2 font-medium">Availability</th>
              <th className="px-3 py-2">
                <span className="sr-only">Select</span>
              </th>
            </tr>
          </thead>
          {groups.map((group) => {
            const focused = focusedPriceTierId != null && focusedPriceTierId === group.priceTierId;
            return (
              <tbody
                key={group.key}
                data-slot="seat-list-tier-group"
                data-price-tier-id={group.priceTierId ?? undefined}
              >
                <tr className={`border-ash border-b ${focused ? "bg-red-wash" : "bg-paper"}`}>
                  <th scope="colgroup" colSpan={5} className="px-3 py-2 text-left">
                    <span className="type-small text-brand-ink">{group.label}</span>
                    <span className="type-caption text-slate tabular ml-2">{group.price}</span>
                    <span className="type-caption text-slate ml-2">
                      ({group.rows.length} {group.rows.length === 1 ? "seat" : "seats"})
                    </span>
                  </th>
                </tr>
                {group.rows.map(({ seat, section }) => {
                  const selected = !!seat.eventSeatId && selectedEventSeatIds.has(seat.eventSeatId);
                  const selectable =
                    selected || (seat.availability === "available" && !!seat.eventSeatId);
                  return (
                    <tr
                      key={seat.seatId}
                      className={`border-ash h-11 border-b align-middle ${focused ? "bg-red-wash/40" : ""}`}
                    >
                      <td className="type-small text-brand-ink px-3 py-2">{section.name}</td>
                      <td className="type-small text-brand-ink tabular px-3 py-2">
                        {seat.rowLabel}
                      </td>
                      <td className="type-small text-brand-ink tabular px-3 py-2">
                        {seat.seatNumber}
                      </td>
                      <td className="type-small text-slate px-3 py-2">
                        {selected ? "Selected" : availabilityLabel(seat.availability)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Button
                          type="button"
                          variant="tertiary"
                          size="sm"
                          disabled={!selectable}
                          aria-pressed={selected}
                          onClick={() => onToggleSeat(seat, section)}
                        >
                          {selected ? "Remove" : "Select"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            );
          })}
        </table>
      </div>
    </div>
  );
}
