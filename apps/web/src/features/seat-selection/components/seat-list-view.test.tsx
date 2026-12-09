import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { makeSeat, makeSeatMap, makeSeatMapSection } from "@/test/fixtures/seat-map";

import { SeatListView } from "./seat-list-view";

describe("SeatListView", () => {
  it("renders seat rows and toggles selection for available seats", () => {
    const onToggleSeat = vi.fn();
    const seatMap = makeSeatMap({
      sections: [
        makeSeatMapSection({
          id: "sec-1",
          name: "Orchestra",
          seats: [
            makeSeat({
              seatId: "seat-1",
              eventSeatId: "event-seat-1",
              rowLabel: "A",
              seatNumber: 1,
              availability: "available",
              priceTierId: "33333333-3333-4333-8333-333333333333",
            }),
            makeSeat({
              seatId: "seat-2",
              eventSeatId: "event-seat-2",
              rowLabel: "A",
              seatNumber: 2,
              availability: "sold",
              priceTierId: "33333333-3333-4333-8333-333333333333",
            }),
          ],
        }),
      ],
    });

    render(
      <SeatListView
        seatMap={seatMap}
        selectedEventSeatIds={new Set(["event-seat-1"])}
        focusedPriceTierId={null}
        onToggleSeat={onToggleSeat}
      />,
    );

    expect(
      screen.getByRole("table", { name: "Seat list view grouped by price tier" }),
    ).toBeTruthy();
    expect(screen.getByText("Standard")).toBeTruthy();

    const rows = screen.getAllByRole("row");
    // column header + tier group header + 2 data rows
    expect(rows).toHaveLength(4);

    const selectedRow = screen.getByRole("cell", { name: "1" }).closest("tr");
    expect(selectedRow).not.toBeNull();
    const removeButton = within(selectedRow as HTMLElement).getByRole("button", { name: "Remove" });
    expect((removeButton as HTMLButtonElement).disabled).toBe(false);
    expect(removeButton.getAttribute("aria-pressed")).toBe("true");
    expect(within(selectedRow as HTMLElement).getByText("Selected")).toBeTruthy();
    // Price is shown in the tier group header.
    expect(screen.getAllByText("$64").length).toBeGreaterThan(0);

    fireEvent.click(removeButton);
    expect(onToggleSeat).toHaveBeenCalledTimes(1);
    expect(onToggleSeat.mock.calls[0]?.[1]).toEqual({ id: "sec-1", name: "Orchestra" });

    const soldRow = screen.getByRole("cell", { name: "2" }).closest("tr");
    expect(soldRow).not.toBeNull();
    const soldButton = within(soldRow as HTMLElement).getByRole("button", {
      name: "Select",
    }) as HTMLButtonElement;
    expect(soldButton.disabled).toBe(true);
    expect(within(soldRow as HTMLElement).getByText("Sold")).toBeTruthy();
  });
});
