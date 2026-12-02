import type { EventSummaryDto, TicketAvailabilityDto } from "@ticket-booking/types";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { eventHref } from "@/lib/routes";

import { EventRow } from "./event-row";

const miraSol: EventSummaryDto = {
  id: "3f3a9a1e-6c2d-4f8b-9a12-7d5e0b2c4f60",
  slug: "mira-sol-night-bloom-tour",
  title: "Mira Sol: Night Bloom Tour",
  category: "concerts",
  startsAt: "2027-03-13T20:00:00-05:00",
  timeZone: "America/New_York",
  eventLifecycle: "upcoming",
  ticketing: {
    availability: "low",
    isDiscounted: false,
    onSaleAt: "2027-02-01T10:00:00-05:00",
    startingPriceMinor: 6400,
    currencyCode: "USD",
  },
  venue: { name: "Meridian Theatre", city: "Washington, DC" },
  image: { src: "https://images.example.com/mira-sol.jpg", alt: "" },
};

const indigoHours: EventSummaryDto = {
  id: "8b7f2c4d-1e3a-4b6f-8c9d-2a5e7f0b1d34",
  slug: "indigo-hours",
  title: "Indigo Hours",
  category: "theater",
  startsAt: "2027-04-10T19:30:00-05:00",
  timeZone: "America/New_York",
  eventLifecycle: "upcoming",
  ticketing: {
    availability: "sold_out",
    isDiscounted: false,
    startingPriceMinor: 3200,
    currencyCode: "USD",
  },
  venue: { name: "Lantern Hall", city: "Baltimore, MD" },
  image: { src: "https://images.example.com/indigo-hours.jpg", alt: "" },
};

function withTicketing(
  event: EventSummaryDto,
  ticketing: Partial<EventSummaryDto["ticketing"]>,
): EventSummaryDto {
  return { ...event, ticketing: { ...event.ticketing, ...ticketing } };
}

/** Models an upstream DTO missing its optional-at-runtime availability value. */
function withoutAvailability(event: EventSummaryDto): EventSummaryDto {
  return withTicketing(event, { availability: undefined as unknown as TicketAvailabilityDto });
}

describe("EventRow", () => {
  it("renders one link with the signature fields from the DTO", () => {
    const { container } = render(<EventRow event={miraSol} />);

    const link = screen.getByRole("link", { name: /Mira Sol: Night Bloom Tour/ });

    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(link.getAttribute("href")).toBe(eventHref(miraSol.slug, miraSol.id));
    expect(link.textContent).toContain("Sat");
    expect(link.textContent).toContain("Mar 13");
    expect(link.textContent).toContain("Sat, Mar 13");
    expect(link.textContent).toContain("Meridian Theatre, Washington, DC");
    expect(link.textContent).toContain("Low availability");
    expect(link.textContent).toContain("From");
    expect(link.textContent).toContain("$64");
    expect(link.textContent).toContain("incl. fees");
    expect(container.querySelector("img")?.getAttribute("src")).toBe(miraSol.image.src);
    expect(container.querySelector("img")?.getAttribute("alt")).toBe("");
  });

  it.each([
    ["available", "Available", "text-slate"],
    ["low", "Low availability", "text-signal"],
    ["sold_out", "Sold out", "text-slate"],
    ["temporarily_unavailable", "Temporarily unavailable", "text-slate"],
    ["not_available", "Tickets unavailable", "text-brand-ink"],
  ] as const)("shows the DTO availability %s as %s", (availability, text, color) => {
    const event = withTicketing(miraSol, { availability, onSaleAt: undefined });
    render(<EventRow event={event} />);

    const label = screen.getByText(text);

    expect(label.getAttribute("data-variant")).toBe(availability);
    expect(label.className).toContain(color);
    expect(label.children).toHaveLength(0);
  });

  it("formats the DTO on-sale date for a not_available event", () => {
    const event = withTicketing(miraSol, { availability: "not_available" });
    render(<EventRow event={event} />);

    const label = screen.getByText("On sale Feb 1");

    expect(label.getAttribute("data-variant")).toBe("not_available");
    expect(label.className).toContain("text-brand-ink");
    expect(screen.queryByText("Tickets unavailable")).toBeNull();
  });

  it("keeps sold out in Slate and the event listed", () => {
    render(<EventRow event={indigoHours} />);

    const status = screen.getByText("Sold out");

    expect(status.getAttribute("data-variant")).toBe("sold_out");
    expect(status.className).toContain("text-slate");
    expect(status.className).not.toContain("text-signal");
    expect(screen.getByRole("link").getAttribute("href")).toBe(
      eventHref(indigoHours.slug, indigoHours.id),
    );
    expect(screen.getByRole("link").textContent).toContain("Lantern Hall, Baltimore, MD");
  });

  it("omits the label when the DTO has no availability", () => {
    const { container } = render(<EventRow event={withoutAvailability(miraSol)} />);

    expect(container.querySelector('[data-slot="status-label"]')).toBeNull();
    expect(screen.queryByText("Low availability")).toBeNull();
    expect(screen.queryByText("Tickets unavailable")).toBeNull();
  });

  it("uses the DTO currency code when a price is published", () => {
    const event = withTicketing(miraSol, { currencyCode: "EUR", startingPriceMinor: 4250 });
    render(<EventRow event={event} />);

    const link = screen.getByRole("link");

    expect(link.textContent).toContain("From");
    expect(link.textContent).toContain("€42.50");
    expect(link.textContent).toContain("incl. fees");
  });

  it("omits the price when the DTO has no starting price", () => {
    const event = withTicketing(miraSol, { startingPriceMinor: undefined });
    render(<EventRow event={event} />);

    const link = screen.getByRole("link");

    expect(link.textContent).not.toContain("From");
    expect(link.textContent).not.toContain("$64");
    expect(link.textContent).not.toContain("incl. fees");
    expect(link.textContent).toContain("Low availability");
  });

  it("uses the ink date-stamp fallback when the DTO image has no source", () => {
    const event: EventSummaryDto = { ...miraSol, image: { src: "", alt: "" } };
    const { container } = render(<EventRow event={event} />);

    const fallback = container.querySelector('[data-slot="media-fallback"]');

    expect(fallback).not.toBeNull();
    expect(fallback?.textContent).toContain("Sat, Mar 13");
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).toBeNull();
  });

  it("nests no link or other interactive control inside the row link", () => {
    render(<EventRow event={miraSol} />);

    const link = screen.getByRole("link");

    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(link.querySelectorAll("a, button, input, select, textarea")).toHaveLength(0);
  });

  it("lets the title clamp to two lines without a block class", () => {
    render(<EventRow event={miraSol} />);

    const title = screen.getByText(miraSol.title);

    expect(title.className).toContain("line-clamp-2");
    expect(title.className).not.toMatch(/(?:^|\s)block(?:\s|$)/);
  });

  it("grows to fit the compact title instead of using a fixed h-20", () => {
    render(<EventRow event={miraSol} />);

    const link = screen.getByRole("link");

    expect(link.className).toContain("min-h-25");
    expect(link.className).not.toMatch(/(?:^|\s)h-20(?:\s|$)/);
  });

  it("renders a thumbnail at least 100px tall", () => {
    render(<EventRow event={miraSol} />);

    const link = screen.getByRole("link");
    const thumbWrapper = link.querySelector("div.w-25");

    expect(thumbWrapper).not.toBeNull();
    expect(thumbWrapper?.className).toContain("w-25");
    expect(thumbWrapper?.className).toContain("md:w-30");
    expect(thumbWrapper?.querySelector("img, [data-slot='media-fallback']")).not.toBeNull();
  });

  it("spans the compact title over both text columns and narrows it at md", () => {
    render(<EventRow event={miraSol} />);

    const link = screen.getByRole("link");
    const title = screen.getByText(miraSol.title);
    const priceCell = Array.from(link.children).find((cell) => cell.textContent?.includes("$64"));

    expect(link.className).toContain("grid-cols-[100px_minmax(0,1fr)_auto]");
    expect(link.className).toContain("md:grid-cols-[120px_minmax(0,1fr)_120px]");
    expect(link.className).toContain("md:min-h-30");
    expect(title.className).toContain("col-[2/4]");
    expect(title.className).toContain("row-[1/2]");
    expect(title.className).toContain("md:col-[2/3]");
    expect(priceCell?.className).toContain("col-[3/4]");
    expect(priceCell?.className).toContain("row-[2/5]");
    expect(priceCell?.className).toContain("md:row-[1/5]");
  });

  it("keeps Concrete hover, the title underline, and the inset focus ring without motion", () => {
    const { container } = render(<EventRow event={miraSol} />);

    const link = screen.getByRole("link");
    const title = screen.getByText(miraSol.title);
    const status = screen.getByText("Low availability");

    expect(link.className).toContain("group");
    expect(link.className).toContain("hover:bg-concrete");
    expect(link.className).toContain("focus-visible:outline-brand-ink");
    expect(link.className).toContain("focus-visible:outline-2");
    expect(link.className).toContain("focus-visible:-outline-offset-2");
    expect(title.className).toContain("group-hover:underline");
    expect(link.className).not.toMatch(/scale|translate|transition-transform|zoom/);
    expect(container.querySelector("img")?.className).not.toMatch(/scale|translate|zoom/);
    expect(status.children).toHaveLength(0);
    expect(status.className).not.toMatch(/bg-|border|rounded|pill/);
    expect(container.querySelector("svg")).toBeNull();
  });
});
