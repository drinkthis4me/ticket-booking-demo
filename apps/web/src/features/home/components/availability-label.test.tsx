import type { TicketAvailabilityDto } from "@ticket-booking/types";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AvailabilityLabel } from "./availability-label";

const colorClasses = ["text-slate", "text-signal", "text-brand-ink"] as const;

const variants: Array<{
  availability: TicketAvailabilityDto;
  text: string;
  color: (typeof colorClasses)[number];
}> = [
  { availability: "available", text: "Available", color: "text-slate" },
  { availability: "low", text: "Low availability", color: "text-signal" },
  { availability: "sold_out", text: "Sold out", color: "text-slate" },
  {
    availability: "temporarily_unavailable",
    text: "Temporarily unavailable",
    color: "text-slate",
  },
  { availability: "not_available", text: "Tickets unavailable", color: "text-brand-ink" },
];

describe("AvailabilityLabel", () => {
  it.each(variants)(
    "renders $availability as text-only $text in $color",
    ({ availability, text, color }) => {
      render(<AvailabilityLabel availability={availability} />);

      const label = screen.getByText(text);

      expect(label.getAttribute("data-slot")).toBe("status-label");
      expect(label.getAttribute("data-variant")).toBe(availability);
      expect(label.className).toContain("type-caption");
      expect(label.className).toContain(color);
      for (const other of colorClasses) {
        if (other !== color) {
          expect(label.className).not.toContain(other);
        }
      }
      expect(label.children).toHaveLength(0);
      expect(label.className).not.toMatch(/bg-|border|rounded|pill/);
    },
  );

  it("uses the display-ready on-sale date for not_available", () => {
    render(<AvailabilityLabel availability="not_available" onSaleDate="Feb 1" />);

    const label = screen.getByText("On sale Feb 1");

    expect(label.getAttribute("data-variant")).toBe("not_available");
    expect(label.className).toContain("text-brand-ink");
    expect(screen.queryByText("Tickets unavailable")).toBeNull();
    expect(label.children).toHaveLength(0);
  });

  it("falls back to Tickets unavailable when no on-sale date is supplied", () => {
    render(<AvailabilityLabel availability="not_available" />);

    expect(screen.getByText("Tickets unavailable").getAttribute("data-variant")).toBe(
      "not_available",
    );
    expect(screen.queryByText(/On sale/)).toBeNull();
  });

  it("renders nothing when availability is undefined, even with an on-sale date", () => {
    const { container } = render(<AvailabilityLabel onSaleDate="Feb 1" />);

    expect(container.textContent).toBe("");
    expect(container.children).toHaveLength(0);
    expect(container.querySelector('[data-slot="status-label"]')).toBeNull();
  });
});
