import { render, screen } from "@testing-library/react";
import type { BookingDetailDto } from "@ticket-booking/types";
import { describe, expect, it } from "vitest";

import { BookingDetailPage } from "./booking-detail-page";

function makeBooking(overrides: Partial<BookingDetailDto> = {}): BookingDetailDto {
  return {
    id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
    status: "CONFIRMED",
    createdAt: "2026-05-01T10:00:00.000Z",
    event: {
      id: "11111111-1111-4111-8111-111111111111",
      title: "Mira Sol: Night Bloom Tour",
      slug: "mira-sol-night-bloom-tour",
      startsAt: "2026-06-10T01:00:00.000Z",
      doorsAt: "2026-06-10T00:00:00.000Z",
      timeZone: "America/New_York",
      venue: {
        name: "Meridian Theatre",
        address: "123 Main St",
        city: "New York",
      },
    },
    seats: [
      {
        ticketId: "11111111-2222-4333-8444-555555555555",
        sectionName: "Orchestra",
        rowLabel: "A",
        seatNumber: 1,
        priceMinor: 6400,
        ticket: {
          status: "ACTIVE",
          qrPayload: "qr-seat-1",
          issuedAt: "2026-05-01T10:00:00.000Z",
        },
      },
      {
        ticketId: "22222222-3333-4444-8555-666666666666",
        sectionName: "Balcony",
        rowLabel: "C",
        seatNumber: 9,
        priceMinor: 6400,
        ticket: {
          status: "ACTIVE",
          qrPayload: "qr-seat-2",
          issuedAt: "2026-05-01T10:00:00.000Z",
        },
      },
    ],
    totalMinor: 12800,
    currencyCode: "USD",
    ...overrides,
  };
}

describe("BookingDetailPage", () => {
  it("renders booking details, tickets, and event/order links for a confirmed booking", () => {
    render(<BookingDetailPage booking={makeBooking()} />);

    expect(screen.getByRole("link", { name: "My tickets" }).getAttribute("href")).toBe("/tickets");
    expect(screen.getAllByText("Mira Sol: Night Bloom Tour").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Meridian Theatre, New York").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Order LT-AAAAAAAA").length).toBeGreaterThan(0);
    expect(screen.getByText("Confirmed")).toBeTruthy();
    expect(screen.getByText("Booked May 1, 2026")).toBeTruthy();

    // ticket stubs
    expect(
      screen.getByLabelText("QR code for Ticket 11111111, Orchestra row A seat 1"),
    ).toBeTruthy();
    expect(screen.getByLabelText("QR code for Ticket 22222222, Balcony row C seat 9")).toBeTruthy();

    // event details / actions
    expect(screen.getByText("Doors 8:00 PM")).toBeTruthy();
    expect(screen.getByRole("link", { name: "View event" }).getAttribute("href")).toBe(
      "/events/mira-sol-night-bloom-tour-11111111-1111-4111-8111-111111111111",
    );
    expect(screen.getByText("Tickets")).toBeTruthy();
    expect(screen.getByText("$128.00")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Contact support" }).getAttribute("href")).toBe(
      "/support",
    );
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("renders cancelled booking state and voids tickets", () => {
    render(<BookingDetailPage booking={makeBooking({ status: "CANCELLED" })} />);

    expect(screen.getByText("Cancelled")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain(
      "This booking was cancelled. The original total was $128.00.",
    );
    expect(screen.queryAllByLabelText(/QR code for/)).toHaveLength(0);
    expect(screen.getAllByText("This ticket is no longer valid.")).toHaveLength(2);
  });
});
