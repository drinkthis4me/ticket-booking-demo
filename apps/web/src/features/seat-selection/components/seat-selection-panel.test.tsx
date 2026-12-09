import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { makeSeatMap, makeSeatMapSection } from "@/test/fixtures/seat-map";

import { createInitialSeatSelectionState, type CartSeat } from "../lib/seat-selection-state";
import { SeatSelectionPanel } from "./seat-selection-panel";

const cartSeat: CartSeat = {
  eventSeatId: "22222222-2222-4222-8222-222222222222",
  seatId: "11111111-1111-4111-8111-111111111111",
  sectionId: "44444444-4444-4444-8444-444444444444",
  sectionName: "Orchestra",
  rowLabel: "A",
  seatNumber: 1,
  seatType: "STANDARD",
  priceMinor: 6400,
  currencyCode: "USD",
  availability: "available",
};

function renderPanel(overrides: Partial<Parameters<typeof SeatSelectionPanel>[0]> = {}) {
  const props = {
    seatMap: makeSeatMap(),
    state: createInitialSeatSelectionState(),
    onTabChange: vi.fn(),
    onFocusPriceTier: vi.fn(),
    onRemoveSeat: vi.fn(),
    onContinue: vi.fn(),
    ...overrides,
  };

  render(<SeatSelectionPanel {...props} />);
  return props;
}

describe("SeatSelectionPanel", () => {
  it("shows price tiers, reports availability counts, and highlights a tier", () => {
    const props = renderPanel({
      seatMap: makeSeatMap({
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
            id: "sec-1",
            name: "Orchestra",
            seats: [
              {
                seatId: "11111111-1111-4111-8111-111111111111",
                eventSeatId: "22222222-2222-4222-8222-222222222222",
                rowLabel: "A",
                seatNumber: 1,
                seatType: "STANDARD",
                x: 100,
                y: 150,
                priceTierId: "55555555-5555-4555-8555-555555555555",
                availability: "available",
              },
              {
                seatId: "11111111-1111-4111-8111-111111111112",
                eventSeatId: "22222222-2222-4222-8222-222222222223",
                rowLabel: "A",
                seatNumber: 2,
                seatType: "STANDARD",
                x: 130,
                y: 150,
                priceTierId: "33333333-3333-4333-8333-333333333333",
                availability: "sold",
              },
            ],
          }),
        ],
      }),
    });

    expect(screen.getByRole("tab", { name: "Prices" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tab", { name: "Cart" }).getAttribute("aria-selected")).toBe("false");

    const tierButtons = screen.getAllByRole("button", { pressed: false });
    // VIP (sortOrder 0) should appear before Standard.
    expect(tierButtons[0]?.textContent).toContain("VIP");
    expect(tierButtons[0]?.textContent).toContain("$120");
    expect(tierButtons[0]?.textContent).toContain("1 seats left");
    expect(tierButtons[1]?.textContent).toContain("Standard");
    expect(tierButtons[1]?.textContent).toContain("$64");
    expect(tierButtons[1]?.textContent).toContain("0 seats left");

    fireEvent.click(screen.getByRole("button", { name: /VIP/i }));
    expect(props.onFocusPriceTier).toHaveBeenCalledWith("55555555-5555-4555-8555-555555555555");

    const continueButton = screen.getByRole("button", {
      name: "Continue to payment",
    }) as HTMLButtonElement;
    expect(continueButton.disabled).toBe(true);
    expect(screen.getByText("0 tickets")).toBeTruthy();
    expect(screen.getByText("Fees included")).toBeTruthy();
  });

  it("shows cart items, supports remove, and enables continue when the cart is valid", () => {
    const props = renderPanel({
      state: {
        ...createInitialSeatSelectionState(),
        activeTab: "cart",
        cart: [cartSeat],
      },
    });

    const cartItem = screen.getByText("Orchestra, A - 1").closest("li");
    expect(cartItem).not.toBeNull();
    expect(within(cartItem as HTMLElement).getByText("$64")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(props.onRemoveSeat).toHaveBeenCalledWith(cartSeat.eventSeatId);

    const continueButton = screen.getByRole("button", {
      name: "Continue to payment",
    }) as HTMLButtonElement;
    expect(continueButton.disabled).toBe(false);

    fireEvent.click(continueButton);
    expect(props.onContinue).toHaveBeenCalledTimes(1);
  });

  it("shows a notice and blocks continue when a cart seat is unavailable", () => {
    renderPanel({
      state: {
        ...createInitialSeatSelectionState(),
        activeTab: "cart",
        notice: "Orchestra, row A, seat 1 was just taken. We removed it from your cart.",
        cart: [{ ...cartSeat, availability: "sold" }],
      },
    });

    expect(screen.getByRole("status").textContent).toContain("was just taken");
    expect(screen.getByText("No longer available")).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Continue to payment" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.getByText("Remove unavailable seats to continue.")).toBeTruthy();
  });
});
