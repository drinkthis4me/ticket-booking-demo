import { act, fireEvent, render, screen } from "@testing-library/react";
import type { BookingListDto, BookingListItemDto } from "@ticket-booking/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TicketsPage } from "./tickets-page";

const { getBookingsMock } = vi.hoisted(() => ({
  getBookingsMock: vi.fn(),
}));

vi.mock("@/features/bookings/lib/booking-client", () => ({
  getBookings: getBookingsMock,
}));

function makeBooking(overrides: Partial<BookingListItemDto> = {}): BookingListItemDto {
  return {
    id: "booking-1",
    status: "CONFIRMED",
    event: {
      title: "Mira Sol: Night Bloom Tour",
      slug: "mira-sol-night-bloom-tour",
      startsAt: "2026-06-10T01:00:00.000Z",
      timeZone: "America/New_York",
      venueName: "Meridian Theatre",
      city: "New York",
    },
    ticketCount: 2,
    totalMinor: 12800,
    currencyCode: "USD",
    createdAt: "2026-05-01T10:00:00.000Z",
    ...overrides,
  };
}

function makeList(
  items: BookingListItemDto[],
  pagination: Partial<BookingListDto["pagination"]> = {},
): BookingListDto {
  return {
    items,
    pagination: {
      page: 1,
      pageSize: 10,
      totalItems: items.length,
      totalPages: 1,
      ...pagination,
    },
  };
}

async function clickAndFlush(element: HTMLElement) {
  await act(async () => {
    fireEvent.click(element);
    await Promise.resolve();
  });
}

describe("TicketsPage", () => {
  beforeEach(() => {
    getBookingsMock.mockReset();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-01T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders upcoming bookings sorted by event start time with links and count", () => {
    render(
      <TicketsPage
        initialBookings={makeList(
          [
            makeBooking({
              id: "booking-later",
              event: {
                ...makeBooking().event,
                title: "Late Show",
                startsAt: "2026-07-10T01:00:00.000Z",
              },
            }),
            makeBooking({
              id: "booking-sooner",
              event: {
                ...makeBooking().event,
                title: "Soon Show",
                startsAt: "2026-06-10T01:00:00.000Z",
              },
            }),
          ],
          { totalItems: 2 },
        )}
        initialError={null}
      />,
    );

    expect(screen.getByRole("heading", { name: "My tickets" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: /Upcoming/ }).getAttribute("aria-selected")).toBe(
      "true",
    );
    expect(screen.getByText("(2)")).toBeTruthy();

    const links = screen.getAllByRole("link", { name: /View tickets/ });
    expect(links).toHaveLength(2);
    expect(links[0]?.getAttribute("href")).toBe("/tickets/booking-sooner");
    expect(links[1]?.getAttribute("href")).toBe("/tickets/booking-later");
    expect(screen.getByText("Soon Show")).toBeTruthy();
    expect(screen.getByText("Late Show")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Show 10 more" })).toBeNull();
  });

  it("shows the empty upcoming state when there are no tickets", () => {
    render(<TicketsPage initialBookings={makeList([])} initialError={null} />);

    expect(screen.getByText("No tickets yet.")).toBeTruthy();
    expect(screen.getByText("When you book, they’ll appear here.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Browse events" }).getAttribute("href")).toBe(
      "/events",
    );
  });

  it("shows the past tab empty state", async () => {
    render(<TicketsPage initialBookings={makeList([makeBooking()])} initialError={null} />);

    await clickAndFlush(screen.getByRole("tab", { name: /Past/ }));

    expect(screen.getByRole("tab", { name: /Past/ }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("No past tickets.")).toBeTruthy();
    expect(screen.getByText("Tickets from past shows will collect here.")).toBeTruthy();
  });

  it("shows an initial error state and retries loading", async () => {
    getBookingsMock.mockResolvedValue(
      makeList(
        [
          makeBooking({
            id: "booking-retry",
            event: { ...makeBooking().event, title: "Retried Show" },
          }),
        ],
        {
          totalItems: 1,
        },
      ),
    );

    render(
      <TicketsPage
        initialBookings={null}
        initialError="We couldn’t load your tickets. Try again."
      />,
    );

    expect(screen.getByText("We couldn’t load your tickets.")).toBeTruthy();
    await clickAndFlush(screen.getByRole("button", { name: "Try again" }));

    expect(getBookingsMock).toHaveBeenCalledWith({ page: 1, pageSize: 10 });
    expect(screen.getByText("Retried Show")).toBeTruthy();
    expect(screen.queryByText("We couldn’t load your tickets.")).toBeNull();
  });

  it("loads the next page and appends unique bookings", async () => {
    getBookingsMock.mockResolvedValue(
      makeList(
        [
          makeBooking({
            id: "booking-2",
            event: {
              ...makeBooking().event,
              title: "Second Show",
              startsAt: "2026-08-01T01:00:00.000Z",
            },
          }),
          // duplicate id should be ignored
          makeBooking({ id: "booking-1" }),
        ],
        { page: 2, pageSize: 10, totalItems: 2, totalPages: 2 },
      ),
    );

    render(
      <TicketsPage
        initialBookings={makeList([makeBooking({ id: "booking-1" })], {
          page: 1,
          pageSize: 10,
          totalItems: 2,
          totalPages: 2,
        })}
        initialError={null}
      />,
    );

    await clickAndFlush(screen.getByRole("button", { name: "Show 10 more" }));

    expect(getBookingsMock).toHaveBeenCalledWith({ page: 2, pageSize: 10 });
    expect(screen.getAllByRole("link", { name: /View tickets/ })).toHaveLength(2);
    expect(screen.getByText("Second Show")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Show 10 more" })).toBeNull();
  });

  it("shows an inline error when loading more fails", async () => {
    getBookingsMock.mockRejectedValue(new Error("network"));

    render(
      <TicketsPage
        initialBookings={makeList([makeBooking({ id: "booking-1" })], {
          page: 1,
          pageSize: 10,
          totalItems: 2,
          totalPages: 2,
        })}
        initialError={null}
      />,
    );

    await clickAndFlush(screen.getByRole("button", { name: "Show 10 more" }));

    expect(screen.getByRole("alert").textContent).toContain("We couldn’t load more tickets");
    // existing items remain visible
    expect(screen.getByText("Mira Sol: Night Bloom Tour")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Show 10 more" })).toBeTruthy();
  });
});
