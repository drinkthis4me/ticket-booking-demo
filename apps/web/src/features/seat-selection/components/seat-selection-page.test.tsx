import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { makeSeat, makeSeatMap, makeSeatMapSection } from "@/test/fixtures/seat-map";

import { SeatSelectionPage } from "./seat-selection-page";

afterEach(() => {
  vi.restoreAllMocks();
});

function mockSvgRect() {
  // D3 zoom/section focus reads SVG size; happy-dom returns zeros by default.
  vi.spyOn(SVGElement.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: 800,
    bottom: 480,
    width: 800,
    height: 480,
    toJSON: () => ({}),
  } as DOMRect);
}

describe("SeatSelectionPage", () => {
  it("renders header, map view, and panel price tiers by default", () => {
    mockSvgRect();
    render(<SeatSelectionPage seatMap={makeSeatMap()} />);

    expect(screen.getByText("Mira Sol: Night Bloom Tour")).toBeTruthy();
    expect(screen.getByText(/Meridian Theatre/)).toBeTruthy();

    // Map view is default.
    expect(screen.getByLabelText("Interactive seat map")).toBeTruthy();
    expect(screen.getByRole("button", { name: "List view" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reset" })).toBeTruthy();

    // Legend renders.
    expect(screen.getByLabelText("Seat legend")).toBeTruthy();
    expect(screen.getByText("Available")).toBeTruthy();
    expect(screen.getByText("Selected")).toBeTruthy();
    expect(screen.getByText("Sold")).toBeTruthy();

    expect(screen.getByRole("tab", { name: "Prices" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Standard/i })).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Continue to payment" }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it("toggles to list view, selects and removes a seat via list buttons", () => {
    mockSvgRect();
    render(<SeatSelectionPage seatMap={makeSeatMap()} />);

    fireEvent.click(screen.getByRole("button", { name: "List view" }));

    expect(screen.getByRole("button", { name: "Map view" })).toBeTruthy();
    expect(
      screen.getByRole("table", { name: "Seat list view grouped by price tier" }),
    ).toBeTruthy();
    const row = screen.getByRole("cell", { name: "1" }).closest("tr");
    expect(row).not.toBeNull();
    fireEvent.click(within(row as HTMLElement).getByRole("button", { name: "Select" }));

    // Selecting switches panel to cart and shows the seat.
    expect(screen.getByRole("tab", { name: "Cart" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("Orchestra, A - 1")).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Continue to payment" }) as HTMLButtonElement).disabled,
    ).toBe(false);

    // Remove via list view button.
    const selectedRow = screen.getByRole("cell", { name: "1" }).closest("tr");
    expect(selectedRow).not.toBeNull();
    const removeButton = within(selectedRow as HTMLElement).getByRole("button", { name: "Remove" });
    expect(removeButton.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(removeButton);

    expect(screen.getByText("No seats selected yet.")).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Continue to payment" }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it("clicking an available seat on the map adds it to the cart", () => {
    mockSvgRect();
    render(<SeatSelectionPage seatMap={makeSeatMap()} />);

    const seatButton = screen.getByRole("button", { name: "Orchestra, row A, seat 1, available" });
    fireEvent.click(seatButton);

    expect(screen.getByRole("tab", { name: "Cart" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("Orchestra, A - 1")).toBeTruthy();
  });

  it("switches to map view and highlights seats when a price tier is focused", () => {
    mockSvgRect();
    const seatMap = makeSeatMap({
      priceTiers: [
        {
          id: "33333333-3333-4333-8333-333333333333",
          name: "Standard",
          description: "Standard seating",
          priceMinor: 6400,
          currencyCode: "USD",
          sortOrder: 1,
        },
        {
          id: "55555555-5555-4555-8555-555555555555",
          name: "VIP",
          description: "Premium seating",
          priceMinor: 12000,
          currencyCode: "USD",
          sortOrder: 0,
        },
      ],
      sections: [
        makeSeatMapSection({
          id: "44444444-4444-4444-8444-444444444444",
          name: "Orchestra",
          seats: [
            makeSeat({
              seatId: "11111111-1111-4111-8111-111111111111",
              eventSeatId: "22222222-2222-4222-8222-222222222222",
              rowLabel: "A",
              seatNumber: 1,
              availability: "available",
              priceTierId: "33333333-3333-4333-8333-333333333333",
            }),
            makeSeat({
              seatId: "11111111-1111-4111-8111-111111111112",
              eventSeatId: "22222222-2222-4222-8222-222222222223",
              rowLabel: "A",
              seatNumber: 2,
              availability: "available",
              priceTierId: "55555555-5555-4555-8555-555555555555",
            }),
          ],
        }),
      ],
    });

    render(<SeatSelectionPage seatMap={seatMap} />);

    // Start in list view.
    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    expect(screen.getByRole("button", { name: "Map view" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /VIP/i }));

    // Focus should switch back to map view and mark matching seats.
    expect(screen.getByRole("button", { name: "List view" })).toBeTruthy();
    expect(screen.getByLabelText("Interactive seat map")).toBeTruthy();

    const vipSeat = screen
      .getByRole("button", { name: "Orchestra, row A, seat 2, available" })
      .closest("g");
    const standardSeat = screen
      .getByRole("button", { name: "Orchestra, row A, seat 1, available" })
      .closest("g");
    expect(vipSeat?.getAttribute("data-highlighted")).toBe("true");
    expect(standardSeat?.getAttribute("data-highlighted")).toBeNull();
  });

  it("does not select unavailable seats", () => {
    mockSvgRect();
    const seatMap = makeSeatMap({
      sections: [
        makeSeatMapSection({
          seats: [
            makeSeat({
              seatId: "11111111-1111-4111-8111-111111111111",
              eventSeatId: "22222222-2222-4222-8222-222222222222",
              rowLabel: "A",
              seatNumber: 1,
              availability: "sold",
            }),
          ],
        }),
      ],
    });

    render(<SeatSelectionPage seatMap={seatMap} />);

    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    const row = screen.getByRole("cell", { name: "1" }).closest("tr");
    expect(row).not.toBeNull();
    const selectButton = within(row as HTMLElement).getByRole("button", {
      name: "Select",
    }) as HTMLButtonElement;
    expect(selectButton.disabled).toBe(true);

    fireEvent.click(selectButton);
    expect(
      (screen.getByRole("button", { name: "Continue to payment" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    fireEvent.click(screen.getByRole("tab", { name: "Cart" }));
    expect(screen.getByText("No seats selected yet.")).toBeTruthy();
  });
});
