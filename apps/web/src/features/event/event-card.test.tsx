import type { EventSummaryDto } from "@ticket-booking/types";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { eventHref } from "@/lib/routes";
import { copperLineRevue, northwestNightMarket, sableArcade } from "@/test/fixtures/catalog";

import { EventCard } from "./event-card";

const now = new Date("2026-11-18T12:00:00Z");

function directSpans(link: Element) {
  return Array.from(link.children).filter((child) => child.tagName === "SPAN");
}

describe("EventCard", () => {
  it("shows DTO date, title, venue, city, image, and published price", () => {
    const { container } = render(<EventCard announcement={sableArcade} now={now} />);

    const link = screen.getByRole("link", { name: /Sable Arcade/ });
    const image = screen.getByRole("img", { name: sableArcade.image.alt });

    expect(link.getAttribute("href")).toBe(eventHref(sableArcade.slug, sableArcade.id));
    expect(link.textContent).toContain("Sat, Apr 3");
    expect(link.textContent).toContain(`${sableArcade.venue.name}, ${sableArcade.venue.city}`);
    expect(link.textContent).toContain("$45");
    expect(link.textContent).not.toContain("On sale");
    expect(image.getAttribute("src")).toBe(sableArcade.image.src);
    expect(container.querySelector('[data-slot="media-fallback"]')).toBeNull();
    expect(directSpans(link)).toHaveLength(4);
    expect(link.lastElementChild?.querySelector(".tabular")).not.toBeNull();
  });

  it("omits the entire price block when the DTO has no starting price", () => {
    const { container } = render(<EventCard announcement={copperLineRevue} now={now} />);

    const link = screen.getByRole("link", { name: /Copper Line Revue/ });

    const venue = screen.getByText(`${copperLineRevue.venue.name}, ${copperLineRevue.venue.city}`);

    expect(link.textContent).toContain("Copper Line Revue");
    expect(link.textContent).toContain("Copper Yard, Richmond, VA");
    expect(link.textContent).not.toMatch(/\$|From|incl\. fees|On sale/);
    expect(container.textContent).not.toMatch(/\$/);
    expect(directSpans(link)).toHaveLength(3);
    expect(link.lastElementChild).toBe(venue);
  });

  it("passes an empty DTO image source to the date-stamp fallback", () => {
    const { container } = render(<EventCard announcement={northwestNightMarket} now={now} />);

    const fallback = container.querySelector('[data-slot="media-fallback"]');

    expect(container.querySelector("img")).toBeNull();
    expect(fallback?.textContent).toContain("Sat, May 8");
    expect(screen.getByRole("link", { name: /Northwest Night Market/ }).textContent).toContain(
      "$28",
    );
  });

  it("keeps only the title underline on hover and stays borderless", () => {
    const { container } = render(<EventCard announcement={sableArcade} now={now} />);

    const link = container.firstElementChild;
    const title = screen.getByText(sableArcade.title);
    const image = screen.getByRole("img", { name: sableArcade.image.alt });

    expect(title.className).toContain("group-hover:underline");
    expect(link?.className).not.toMatch(
      /scale|translate|transition-transform|zoom|rounded|shadow|bg-/,
    );
    expect(image.className).not.toMatch(/scale|transition|transform/);
    expect(container.querySelector("svg")).toBeNull();
  });

  it("uses the DTO currency when a price is published", () => {
    const announcement: EventSummaryDto = {
      ...sableArcade,
      ticketing: { ...sableArcade.ticketing, currencyCode: "EUR", startingPriceMinor: 4250 },
    };

    render(<EventCard announcement={announcement} now={now} />);

    expect(screen.getByText("€42.50")).toBeTruthy();
  });

  it("uses the supplied reference date for the 12-month year rule", () => {
    render(<EventCard announcement={sableArcade} now={new Date("2025-01-01T12:00:00Z")} />);

    expect(screen.getByText("Sat, Apr 3, 2027")).toBeTruthy();
    expect(screen.queryByText("Sat, Apr 3")).toBeNull();
  });
});
