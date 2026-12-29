import { render, screen } from "@testing-library/react";
import type { BookingDetailDto } from "@ticket-booking/types";
import { describe, expect, it } from "vitest";

import { BookingConfirmationPage } from "./booking-confirmation-page";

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
        sectionName: "Orchestra",
        rowLabel: "A",
        seatNumber: 2,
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

describe("BookingConfirmationPage", () => {
  it("renders confirmation details, ticket stubs, and account/support actions", () => {
    render(<BookingConfirmationPage booking={makeBooking()} email="fan@example.com" />);

    expect(screen.getByText("You’re in.")).toBeTruthy();
    expect(screen.getByText("Demo booking recorded. No payment was taken.")).toBeTruthy();
    expect(
      screen.getByText("Tickets are in your account and on the way to fan@example.com."),
    ).toBeTruthy();

    expect(
      screen.getByLabelText("QR code for Ticket 11111111, Orchestra row A seat 1"),
    ).toBeTruthy();
    expect(
      screen.getByLabelText("QR code for Ticket 22222222, Orchestra row A seat 2"),
    ).toBeTruthy();

    expect(screen.getAllByText("Order LT-AAAAAAAA").length).toBeGreaterThan(0);
    expect(screen.getByText("$128.00 total")).toBeTruthy();
    expect(screen.getByRole("link", { name: "View my tickets" }).getAttribute("href")).toBe(
      "/tickets",
    );
    expect(screen.getByRole("link", { name: "Contact support" }).getAttribute("href")).toBe(
      "/support",
    );
    expect(screen.getByRole("button", { name: "Add to calendar" })).toBeTruthy();
  });
});
