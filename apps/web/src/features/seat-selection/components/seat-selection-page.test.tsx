import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { FetchError } from "ofetch";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithAuthStore } from "@/test/auth-store-test-utils";
import { makeSeat, makeSeatMap, makeSeatMapSection } from "@/test/fixtures/seat-map";

import { SeatSelectionPage } from "./seat-selection-page";

const { pushMock, createHoldMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  createHoldMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

vi.mock("@/features/checkout/lib/hold-client", () => ({
  createHold: createHoldMock,
  getHold: vi.fn(),
  releaseHold: vi.fn(),
}));

afterEach(() => {
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

beforeEach(() => {
  pushMock.mockReset();
  createHoldMock.mockReset();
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

function authenticatedUser() {
  return {
    id: "user-1",
    email: "buyer@example.com",
    emailVerified: true,
    name: "Buyer Example",
    role: ["CUSTOMER" as const],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

describe("SeatSelectionPage", () => {
  it("renders header, map view, and panel price tiers by default", () => {
    mockSvgRect();
    renderWithAuthStore(<SeatSelectionPage seatMap={makeSeatMap()} />);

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
    renderWithAuthStore(<SeatSelectionPage seatMap={makeSeatMap()} />);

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
    renderWithAuthStore(<SeatSelectionPage seatMap={makeSeatMap()} />);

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

    renderWithAuthStore(<SeatSelectionPage seatMap={seatMap} />);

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

    renderWithAuthStore(<SeatSelectionPage seatMap={seatMap} />);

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

  it("opens the sign-in modal for guests and preserves the seat selection callback", async () => {
    mockSvgRect();
    const seatMap = makeSeatMap();
    renderWithAuthStore(<SeatSelectionPage seatMap={seatMap} />);

    fireEvent.click(screen.getByRole("button", { name: "Orchestra, row A, seat 1, available" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));

    expect(await screen.findByText("Reserve these seats")).toBeTruthy();
    expect(
      screen.getByText("Sign in or create an account to reserve your selected seats."),
    ).toBeTruthy();

    const signInLink = screen.getByRole("link", { name: "Sign in" });
    const signUpLink = screen.getByRole("link", { name: "Create account" });
    expect(signInLink.getAttribute("href")).toContain("/sign-in?callbackUrl=");
    expect(signUpLink.getAttribute("href")).toContain("/sign-up?callbackUrl=");
    expect(signInLink.getAttribute("href")).toContain(
      encodeURIComponent(`/events/${seatMap.event.slug}-${seatMap.event.id}/seats`),
    );
    expect(createHoldMock).not.toHaveBeenCalled();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("creates a hold and navigates to checkout for authenticated users", async () => {
    mockSvgRect();
    const seatMap = makeSeatMap();
    createHoldMock.mockResolvedValue({ id: "hold-123" });

    renderWithAuthStore(<SeatSelectionPage seatMap={seatMap} />, { user: authenticatedUser() });

    fireEvent.click(screen.getByRole("button", { name: "Orchestra, row A, seat 1, available" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
      await Promise.resolve();
    });

    // await waitFor(() => {
    //   expect(createHoldMock).toHaveBeenCalledTimes(1);
    // });
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/checkout/holds/hold-123");
    });

    expect(createHoldMock).toHaveBeenCalledTimes(1);
    expect(createHoldMock).toHaveBeenCalledWith(
      seatMap.event.id,
      ["22222222-2222-4222-8222-222222222222"],
      expect.any(String),
    );
    expect(pushMock).toHaveBeenCalledWith("/checkout/holds/hold-123");
  });

  it("shows an unavailable-seat message when hold creation conflicts", async () => {
    mockSvgRect();
    const seatMap = makeSeatMap();
    const conflict = Object.assign(new FetchError("Conflict"), {
      status: 409,
      statusCode: 409,
      data: { code: "SEAT_NOT_AVAILABLE", detail: "Seat unavailable" },
    });
    createHoldMock.mockRejectedValue(conflict);

    renderWithAuthStore(<SeatSelectionPage seatMap={seatMap} />, { user: authenticatedUser() });

    fireEvent.click(screen.getByRole("button", { name: "Orchestra, row A, seat 1, available" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
      await Promise.resolve();
    });

    expect(
      await screen.findByText(
        "One or more selected seats are no longer available. Please review your selection.",
      ),
    ).toBeTruthy();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("resumes a pending selection for an authenticated user and auto-creates a hold", async () => {
    mockSvgRect();
    const seatMap = makeSeatMap();
    window.sessionStorage.setItem(
      `pending-seat-selection:${seatMap.event.id}`,
      JSON.stringify({
        eventId: seatMap.event.id,
        eventSeatIds: ["22222222-2222-4222-8222-222222222222"],
        createdAt: Date.now(),
        requestKey: "resume-key",
      }),
    );
    createHoldMock.mockResolvedValue({ id: "hold-resumed" });

    renderWithAuthStore(<SeatSelectionPage seatMap={seatMap} />, { user: authenticatedUser() });

    await waitFor(() => {
      expect(createHoldMock).toHaveBeenCalledWith(
        seatMap.event.id,
        ["22222222-2222-4222-8222-222222222222"],
        "resume-key",
      );
    });
    expect(pushMock).toHaveBeenCalledWith("/checkout/holds/hold-resumed");
  });

  it("shows a review message and does not create a hold when a resumed selection contains an unavailable seat", async () => {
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
    window.sessionStorage.setItem(
      `pending-seat-selection:${seatMap.event.id}`,
      JSON.stringify({
        eventId: seatMap.event.id,
        eventSeatIds: ["22222222-2222-4222-8222-222222222222"],
        createdAt: Date.now(),
        requestKey: "resume-key",
      }),
    );

    renderWithAuthStore(<SeatSelectionPage seatMap={seatMap} />, { user: authenticatedUser() });

    expect(
      await screen.findByText(
        "One or more selected seats are no longer available. Please review your selection.",
      ),
    ).toBeTruthy();
    expect(createHoldMock).not.toHaveBeenCalled();
    expect(pushMock).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem(`pending-seat-selection:${seatMap.event.id}`)).toBeNull();
  });
});
