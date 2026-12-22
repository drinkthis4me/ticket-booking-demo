import { act, fireEvent, render, screen } from "@testing-library/react";
import type { HoldDetailDto } from "@ticket-booking/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CheckoutPage } from "./checkout-page";

const { pushMock, getHoldMock, releaseHoldMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  getHoldMock: vi.fn(),
  releaseHoldMock: vi.fn(),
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
  getHold: getHoldMock,
  releaseHold: releaseHoldMock,
}));

function makeHold(overrides: Partial<HoldDetailDto> = {}): HoldDetailDto {
  return {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    eventId: "11111111-1111-4111-8111-111111111111",
    event: {
      slug: "mira-sol-night-bloom-tour",
      title: "Mira Sol: Night Bloom Tour",
      startsAt: "2026-06-10T01:00:00.000Z",
      timeZone: "America/New_York",
      venue: { name: "Meridian Theatre", city: "New York" },
    },
    status: "ACTIVE",
    expiresAt: "2026-12-21T10:10:00.000Z",
    serverNow: "2026-12-21T10:00:00.000Z",
    seats: [
      {
        eventSeatId: "22222222-2222-4222-8222-222222222222",
        sectionName: "Orchestra",
        rowLabel: "A",
        seatNumber: 1,
        priceMinor: 6400,
      },
      {
        eventSeatId: "22222222-2222-4222-8222-222222222223",
        sectionName: "Orchestra",
        rowLabel: "A",
        seatNumber: 2,
        priceMinor: 6400,
      },
    ],
    totalMinor: 12800,
    currencyCode: "USD",
    ...overrides,
  };
}

describe("CheckoutPage", () => {
  beforeEach(() => {
    pushMock.mockReset();
    getHoldMock.mockReset();
    releaseHoldMock.mockReset();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-21T10:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("renders an active hold with review details, countdown, and an enabled pay action", () => {
    render(<CheckoutPage initialHold={makeHold()} />);

    expect(screen.getAllByText("Mira Sol: Night Bloom Tour").length).toBeGreaterThan(0);
    expect(screen.getByText(/Orchestra\s+Row A\s+Seats 1, 2/)).toBeTruthy();
    expect(screen.getAllByText("$128.00").length).toBeGreaterThan(0);

    const payButton = screen.getByRole("button", { name: "Pay $128.00" }) as HTMLButtonElement;
    expect(payButton.disabled).toBe(false);

    expect(screen.getByText("Seats held for 10:00")).toBeTruthy();
    expect(screen.getByLabelText("Seats held for 10:00")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cancel checkout" })).toBeTruthy();
  });

  it("does not navigate or call hold APIs when Pay is clicked (no-op)", () => {
    render(<CheckoutPage initialHold={makeHold()} />);

    fireEvent.click(screen.getByRole("button", { name: "Pay $128.00" }));

    expect(pushMock).not.toHaveBeenCalled();
    expect(releaseHoldMock).not.toHaveBeenCalled();
    expect(getHoldMock).not.toHaveBeenCalled();
  });

  it("releases the hold and navigates back to the seat map when cancel is clicked", async () => {
    releaseHoldMock.mockResolvedValue(undefined);

    render(<CheckoutPage initialHold={makeHold()} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Cancel checkout" }));
      await Promise.resolve();
    });

    expect(releaseHoldMock).toHaveBeenCalledWith("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
    expect(pushMock).toHaveBeenCalledWith(
      "/events/mira-sol-night-bloom-tour-11111111-1111-4111-8111-111111111111/seats",
    );
  });

  it("shows an expired hold message and a way back to seat selection without an active pay action", () => {
    render(<CheckoutPage initialHold={makeHold({ status: "EXPIRED" })} />);

    expect(screen.getByText("Hold expired")).toBeTruthy();
    expect(screen.getByText("Your hold expired. The seats went back on sale.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Select seats again" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Pay / })).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancel checkout" })).toBeNull();
  });
});
