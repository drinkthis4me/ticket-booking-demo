import { describe, expect, it } from "vitest";

import {
  canContinueToPayment,
  cartTotalMinor,
  createInitialSeatSelectionState,
  hasUnavailableSeats,
  markSeatsUnavailable,
  MAX_SEATS_PER_ORDER,
  removeSeat,
  ticketCount,
  toggleSeat,
  type CartSeat,
} from "./seat-selection-state";

function makeCartSeat(overrides: Partial<CartSeat> = {}): CartSeat {
  return {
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
    ...overrides,
  };
}

describe("seat-selection-state", () => {
  it("starts with an empty cart and no notice", () => {
    const state = createInitialSeatSelectionState();

    expect(state.cart).toEqual([]);
    expect(state.activeTab).toBe("priceTiers");
    expect(state.focusedPriceTierId).toBeNull();
    expect(state.notice).toBeNull();
    expect(canContinueToPayment(state)).toBe(false);
  });

  it("adds an available seat and switches to the cart tab", () => {
    const seat = makeCartSeat();
    const result = toggleSeat(createInitialSeatSelectionState(), seat);

    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("Expected toggle to succeed");

    expect(result.state.cart).toEqual([seat]);
    expect(result.state.activeTab).toBe("cart");
    expect(result.state.notice).toBeNull();
    expect(ticketCount(result.state)).toBe(1);
    expect(cartTotalMinor(result.state)).toBe(6400);
    expect(canContinueToPayment(result.state)).toBe(true);
  });

  it("removes a selected seat when toggled again", () => {
    const seat = makeCartSeat();
    const selected = toggleSeat(createInitialSeatSelectionState(), seat);
    if (!selected.ok) throw new Error("Expected toggle to succeed");

    const removed = toggleSeat(selected.state, seat);

    expect(removed).toEqual({
      ok: true,
      state: {
        ...selected.state,
        cart: [],
        notice: null,
      },
    });
  });

  it("blocks adding a seat when the cart is at the max", () => {
    let state = createInitialSeatSelectionState();
    for (let i = 0; i < MAX_SEATS_PER_ORDER; i++) {
      const result = toggleSeat(
        state,
        makeCartSeat({
          eventSeatId: `22222222-2222-4222-8222-2222222222${String(i).padStart(2, "0")}`,
          seatId: `11111111-1111-4111-8111-1111111111${String(i).padStart(2, "0")}`,
          seatNumber: i + 1,
        }),
      );
      if (!result.ok) throw new Error(`Expected seat ${i + 1} to be added`);
      state = result.state;
    }

    const blocked = toggleSeat(
      state,
      makeCartSeat({
        eventSeatId: "22222222-2222-4222-8222-222222222299",
        seatId: "11111111-1111-4111-8111-111111111199",
        seatNumber: 99,
      }),
    );

    expect(blocked.ok).toBe(false);
    if (blocked.ok) throw new Error("Expected max-seat toggle to fail");
    expect(blocked.reason).toBe("max_seats");
    expect(blocked.state.cart).toHaveLength(MAX_SEATS_PER_ORDER);
    expect(blocked.state.notice).toBe(
      `Only ${MAX_SEATS_PER_ORDER} seats per order. Remove a seat to add another.`,
    );
  });

  it("blocks seats that are not available", () => {
    const result = toggleSeat(
      createInitialSeatSelectionState(),
      makeCartSeat({ availability: "sold" }),
    );

    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("Expected unavailable seat to fail");
    expect(result.reason).toBe("not_available");
    expect(result.state.cart).toEqual([]);
  });

  it("blocks seats without an eventSeatId", () => {
    const result = toggleSeat(createInitialSeatSelectionState(), makeCartSeat({ eventSeatId: "" }));

    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("Expected missing eventSeatId to fail");
    expect(result.reason).toBe("missing_event_seat");
  });

  it("removes a seat explicitly and sets a notice", () => {
    const selected = toggleSeat(createInitialSeatSelectionState(), makeCartSeat());
    if (!selected.ok) throw new Error("Expected toggle to succeed");

    const next = removeSeat(selected.state, "22222222-2222-4222-8222-222222222222");

    expect(next.cart).toEqual([]);
    expect(next.notice).toBe("Seat removed.");
  });

  it("marks matching cart seats as unavailable and explains the change", () => {
    const first = makeCartSeat();
    const second = makeCartSeat({
      eventSeatId: "22222222-2222-4222-8222-222222222223",
      seatId: "11111111-1111-4111-8111-111111111112",
      sectionName: "Balcony",
      rowLabel: "C",
      seatNumber: 7,
      priceMinor: 5200,
    });
    let state = createInitialSeatSelectionState();
    for (const seat of [first, second]) {
      const result = toggleSeat(state, seat);
      if (!result.ok) throw new Error("Expected toggle to succeed");
      state = result.state;
    }

    const next = markSeatsUnavailable(state, [second.eventSeatId]);

    expect(next.cart[0]?.availability).toBe("available");
    expect(next.cart[1]?.availability).toBe("sold");
    expect(hasUnavailableSeats(next)).toBe(true);
    expect(canContinueToPayment(next)).toBe(false);
    expect(next.notice).toBe(
      "Balcony, row C, seat 7 was just taken. We removed it from your cart.",
    );
    expect(cartTotalMinor(next)).toBe(11600);
  });

  it("returns the same state when no matching available cart seat is marked unavailable", () => {
    const selected = toggleSeat(createInitialSeatSelectionState(), makeCartSeat());
    if (!selected.ok) throw new Error("Expected toggle to succeed");

    const next = markSeatsUnavailable(selected.state, ["99999999-9999-4999-8999-999999999999"]);

    expect(next).toBe(selected.state);
  });
});
