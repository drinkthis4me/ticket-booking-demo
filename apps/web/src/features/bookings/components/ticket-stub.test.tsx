import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TicketStub } from "./ticket-stub";

const baseProps = {
  eventTitle: "Mira Sol: Night Bloom Tour",
  eventDateLine: "Saturday, March 13, 2027, 8:00 PM ET",
  venueLine: "Meridian Theatre, Washington, DC",
  orderReference: "LT-ABC12345",
  sectionName: "Orchestra",
  rowLabel: "A",
  seatNumber: 8,
  ticketId: "11111111-2222-3333-4444-555555555555",
  qrPayload: "qr-payload-123",
  timeZone: "America/New_York",
} as const;

describe("TicketStub", () => {
  it("renders an active ticket with QR code and scan instruction", () => {
    render(<TicketStub {...baseProps} ticketStatus="ACTIVE" />);

    expect(screen.getByText("Mira Sol: Night Bloom Tour")).toBeTruthy();
    expect(screen.getByText("Saturday, March 13, 2027, 8:00 PM ET")).toBeTruthy();
    expect(screen.getByText("Meridian Theatre, Washington, DC")).toBeTruthy();
    expect(screen.getByText("LT-ABC12345")).toBeTruthy();
    expect(screen.getByText("Orchestra")).toBeTruthy();
    expect(screen.getByText("A")).toBeTruthy();
    expect(screen.getByText("8")).toBeTruthy();
    expect(screen.getByText("Scan at entry")).toBeTruthy();
    expect(screen.getByText("Ticket 11111111")).toBeTruthy();
    expect(
      screen.getByLabelText("QR code for Ticket 11111111, Orchestra row A seat 8"),
    ).toBeTruthy();
    expect(screen.queryByText("Ticket void")).toBeNull();
    expect(screen.queryByText("Scanned")).toBeNull();
  });

  it("renders a used ticket with scanned timestamp", () => {
    render(
      <TicketStub {...baseProps} ticketStatus="USED" checkedInAt="2027-03-13T23:15:00.000Z" />,
    );

    expect(screen.getByText("Scanned")).toBeTruthy();
    expect(screen.getByText(/Scanned Mar 13/)).toBeTruthy();
    expect(screen.queryByText("Scan at entry")).toBeNull();
    expect(
      screen.getByLabelText("QR code for Ticket 11111111, Orchestra row A seat 8"),
    ).toBeTruthy();
  });

  it("renders a void ticket without a QR code", () => {
    render(<TicketStub {...baseProps} ticketStatus="VOID" />);

    expect(screen.getByText("This ticket is no longer valid.")).toBeTruthy();
    expect(screen.getByLabelText("Ticket void")).toBeTruthy();
    expect(screen.queryByLabelText(/QR code for/)).toBeNull();
    expect(screen.queryByText("Scan at entry")).toBeNull();
  });

  it("renders a cancelled booking ticket as void when voided is true", () => {
    render(<TicketStub {...baseProps} ticketStatus="ACTIVE" voided />);

    expect(screen.getByText("This ticket is no longer valid.")).toBeTruthy();
    expect(screen.queryByLabelText(/QR code for/)).toBeNull();
  });
});
