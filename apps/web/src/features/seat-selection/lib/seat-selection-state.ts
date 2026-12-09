import type { SeatAvailability, SeatType } from "@ticket-booking/types";

export const MAX_SEATS_PER_ORDER = 8;

export interface CartSeat {
  eventSeatId: string;
  seatId: string;
  sectionId: string;
  sectionName: string;
  rowLabel: string;
  seatNumber: number;
  seatType: SeatType;
  priceMinor: number;
  currencyCode: string;
  availability: SeatAvailability;
}

export interface SeatSelectionState {
  cart: CartSeat[];
  activeTab: "priceTiers" | "cart";
  focusedPriceTierId: string | null;
  notice: string | null;
}

export function createInitialSeatSelectionState(): SeatSelectionState {
  return {
    cart: [],
    activeTab: "priceTiers",
    focusedPriceTierId: null,
    notice: null,
  };
}

export function isSeatSelected(state: SeatSelectionState, eventSeatId: string): boolean {
  return state.cart.some((seat) => seat.eventSeatId === eventSeatId);
}

export function cartTotalMinor(state: SeatSelectionState): number {
  return state.cart.reduce((sum, seat) => sum + seat.priceMinor, 0);
}

export function ticketCount(state: SeatSelectionState): number {
  return state.cart.length;
}

export function hasUnavailableSeats(state: SeatSelectionState): boolean {
  return state.cart.some((seat) => seat.availability !== "available");
}

export function canContinueToPayment(state: SeatSelectionState): boolean {
  return state.cart.length > 0 && !hasUnavailableSeats(state);
}

export type ToggleSeatResult =
  | { ok: true; state: SeatSelectionState }
  | {
      ok: false;
      reason: "max_seats" | "not_available" | "missing_event_seat";
      state: SeatSelectionState;
    };

export function toggleSeat(state: SeatSelectionState, seat: CartSeat): ToggleSeatResult {
  const existing = state.cart.find((item) => item.eventSeatId === seat.eventSeatId);
  if (existing) {
    return {
      ok: true,
      state: {
        ...state,
        notice: null,
        cart: state.cart.filter((item) => item.eventSeatId !== seat.eventSeatId),
      },
    };
  }

  if (!seat.eventSeatId) {
    return { ok: false, reason: "missing_event_seat", state };
  }

  if (seat.availability !== "available") {
    return { ok: false, reason: "not_available", state };
  }

  if (state.cart.length >= MAX_SEATS_PER_ORDER) {
    return {
      ok: false,
      reason: "max_seats",
      state: {
        ...state,
        notice: `Only ${MAX_SEATS_PER_ORDER} seats per order. Remove a seat to add another.`,
      },
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      notice: null,
      cart: [...state.cart, seat],
      activeTab: "cart",
    },
  };
}

export function removeSeat(state: SeatSelectionState, eventSeatId: string): SeatSelectionState {
  return {
    ...state,
    notice: "Seat removed.",
    cart: state.cart.filter((seat) => seat.eventSeatId !== eventSeatId),
  };
}

export function markSeatsUnavailable(
  state: SeatSelectionState,
  unavailableEventSeatIds: string[],
): SeatSelectionState {
  if (unavailableEventSeatIds.length === 0) return state;
  const unavailable = new Set(unavailableEventSeatIds);
  let changed = false;
  const cart = state.cart.map((seat) => {
    if (!unavailable.has(seat.eventSeatId) || seat.availability !== "available") return seat;
    changed = true;
    return { ...seat, availability: "sold" as const };
  });
  if (!changed) return state;

  const names = cart
    .filter((seat) => unavailable.has(seat.eventSeatId))
    .map((seat) => `${seat.sectionName}, row ${seat.rowLabel}, seat ${seat.seatNumber}`);
  const notice =
    names.length === 1
      ? `${names[0]} was just taken. We removed it from your cart.`
      : `${names.length} seats were just taken. We removed them from your cart.`;

  return { ...state, cart, notice };
}

export function setActiveTab(
  state: SeatSelectionState,
  tab: "priceTiers" | "cart",
): SeatSelectionState {
  return { ...state, activeTab: tab };
}

export function focusPriceTier(
  state: SeatSelectionState,
  priceTierId: string | null,
): SeatSelectionState {
  return {
    ...state,
    focusedPriceTierId: state.focusedPriceTierId === priceTierId ? null : priceTierId,
  };
}

export function clearNotice(state: SeatSelectionState): SeatSelectionState {
  return { ...state, notice: null };
}
