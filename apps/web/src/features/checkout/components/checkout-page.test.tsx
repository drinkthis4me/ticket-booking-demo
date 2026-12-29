import { act, fireEvent, render, screen } from "@testing-library/react";
import type { HoldDetailDto } from "@ticket-booking/types";
import { FetchError } from "ofetch";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CheckoutPage } from "./checkout-page";

const { pushMock, replaceMock, getHoldMock, releaseHoldMock, purchaseHoldMock } = vi.hoisted(
  () => ({
    pushMock: vi.fn(),
    replaceMock: vi.fn(),
    getHoldMock: vi.fn(),
    releaseHoldMock: vi.fn(),
    purchaseHoldMock: vi.fn(),
  }),
);

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: vi.fn(),
    replace: replaceMock,
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

vi.mock("@/features/checkout/lib/hold-client", () => ({
  getHold: getHoldMock,
  releaseHold: releaseHoldMock,
  purchaseHold: purchaseHoldMock,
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

function fetchError(status: number, data?: unknown) {
  return Object.assign(new FetchError(`Request failed with ${status}`), {
    statusCode: status,
    status,
    data,
  });
}

async function flushPromises() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
}

async function clickAndFlush(element: HTMLElement) {
  await act(async () => {
    fireEvent.click(element);
  });
  await flushPromises();
}

describe("CheckoutPage", () => {
  beforeEach(() => {
    pushMock.mockReset();
    replaceMock.mockReset();
    getHoldMock.mockReset();
    releaseHoldMock.mockReset();
    purchaseHoldMock.mockReset();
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
    expect(screen.getByLabelText("Hold timer")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cancel checkout" })).toBeTruthy();
  });

  it("purchases the hold and navigates to booking confirmation on success", async () => {
    let resolvePurchase!: (value: { bookingId: string }) => void;
    purchaseHoldMock.mockImplementation(
      () =>
        new Promise<{ bookingId: string }>((resolve) => {
          resolvePurchase = resolve;
        }),
    );

    render(<CheckoutPage initialHold={makeHold()} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Pay $128.00" }));
      await Promise.resolve();
    });

    expect(purchaseHoldMock).toHaveBeenCalledWith("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
    const busyButton = screen.getByRole("button", {
      name: "Recording booking…",
    }) as HTMLButtonElement;
    expect(busyButton.disabled).toBe(true);

    await act(async () => {
      resolvePurchase({ bookingId: "booking-1" });
    });
    await flushPromises();

    expect(replaceMock).toHaveBeenCalledWith("/checkout/success/booking-1");
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("ignores duplicate pay clicks while a purchase is in flight", async () => {
    let resolvePurchase!: (value: { bookingId: string }) => void;
    purchaseHoldMock.mockImplementation(
      () =>
        new Promise<{ bookingId: string }>((resolve) => {
          resolvePurchase = resolve;
        }),
    );

    render(<CheckoutPage initialHold={makeHold()} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Pay $128.00" }));
      await Promise.resolve();
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Recording booking…" }));
      await Promise.resolve();
    });

    expect(purchaseHoldMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolvePurchase({ bookingId: "booking-1" });
      await Promise.resolve();
    });
  });

  it("redirects to sign-in with checkout callback on 401 purchase failure", async () => {
    purchaseHoldMock.mockRejectedValue(fetchError(401));

    render(<CheckoutPage initialHold={makeHold()} />);

    await clickAndFlush(screen.getByRole("button", { name: "Pay $128.00" }));

    expect(pushMock).toHaveBeenCalledWith(
      "/sign-in?callbackUrl=%2Fcheckout%2Fholds%2Faaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    );
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("returns to seat selection on 404 purchase failure", async () => {
    purchaseHoldMock.mockRejectedValue(fetchError(404));

    render(<CheckoutPage initialHold={makeHold()} />);

    await clickAndFlush(screen.getByRole("button", { name: "Pay $128.00" }));

    expect(pushMock).toHaveBeenCalledWith(
      "/events/mira-sol-night-bloom-tour-11111111-1111-4111-8111-111111111111/seats",
    );
  });

  it("on 409 purchase conflict, redirects to success when refetched hold is already consumed", async () => {
    purchaseHoldMock.mockRejectedValue(fetchError(409));
    getHoldMock.mockResolvedValue(
      makeHold({
        status: "CONSUMED",
        bookingId: "booking-from-hold" as HoldDetailDto["bookingId"],
      }),
    );

    render(<CheckoutPage initialHold={makeHold()} />);

    await clickAndFlush(screen.getByRole("button", { name: "Pay $128.00" }));

    expect(getHoldMock).toHaveBeenCalledWith("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
    expect(replaceMock).toHaveBeenCalledWith("/checkout/success/booking-from-hold");
  });

  it("on 409 purchase conflict, shows the problem detail when hold is no longer purchasable", async () => {
    purchaseHoldMock.mockRejectedValue(
      fetchError(409, {
        type: "about:blank",
        title: "Conflict",
        status: 409,
        detail: "Hold expired before purchase completed.",
        code: "HOLD_NOT_PURCHASABLE",
        timestamp: "2026-12-21T10:00:00.000Z",
      }),
    );
    getHoldMock.mockResolvedValue(makeHold({ status: "EXPIRED" }));

    render(<CheckoutPage initialHold={makeHold()} />);

    await clickAndFlush(screen.getByRole("button", { name: "Pay $128.00" }));

    expect(screen.getByText("Hold expired before purchase completed.")).toBeTruthy();
    expect(replaceMock).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Select seats again" })).toBeTruthy();
  });

  it("shows a generic error when purchase fails unexpectedly", async () => {
    purchaseHoldMock.mockRejectedValue(new Error("network down"));

    render(<CheckoutPage initialHold={makeHold()} />);

    await clickAndFlush(screen.getByRole("button", { name: "Pay $128.00" }));

    expect(screen.getByText("We couldn’t record your booking. Try again.")).toBeTruthy();
    const payButton = screen.getByRole("button", { name: "Pay $128.00" }) as HTMLButtonElement;
    expect(payButton.disabled).toBe(false);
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
