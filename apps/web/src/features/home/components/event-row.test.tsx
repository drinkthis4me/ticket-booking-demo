import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { homeCatalog, type EventSummary } from "@/features/home/lib/catalog";
import { eventHref } from "@/lib/routes";

import { EventRow } from "./event-row";

function event(slug: string): EventSummary {
  const found = homeCatalog.events.find((item) => item.slug === slug);

  if (!found) {
    throw new Error(`Missing test event: ${slug}`);
  }

  return found;
}

describe("EventRow", () => {
  it("renders one link with the signature fields", () => {
    const mira = event("mira-sol-night-bloom-tour");
    render(<EventRow event={mira} />);

    const link = screen.getByRole("link", { name: /Mira Sol: Night Bloom Tour/ });

    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(link.getAttribute("href")).toBe(eventHref(mira.slug));
    expect(link.textContent).toContain("Sat");
    expect(link.textContent).toContain("Mar 13");
    expect(link.textContent).toContain("Meridian Theatre, Washington, DC");
    expect(link.textContent).toContain("From");
    expect(link.textContent).toContain("$64");
    expect(link.textContent).toContain("incl. fees");
    expect(link.textContent).toContain("Low availability");
  });

  it("nests no link or button inside the row link", () => {
    render(<EventRow event={event("mira-sol-night-bloom-tour")} />);

    const link = screen.getByRole("link");

    expect(link.querySelector("a, button, input, select, textarea")).toBeNull();
  });

  it("shows sold out in Slate and keeps the event listed", () => {
    const indigo = event("indigo-hours");
    render(<EventRow event={indigo} />);

    const status = screen.getByText("Sold out");

    expect(status.className).toContain("text-slate");
    expect(screen.getByRole("link").getAttribute("href")).toBe(eventHref(indigo.slug));
  });

  it("omits availability for events without that data", () => {
    render(<EventRow event={event("the-lantern-room-winter-program")} />);

    expect(screen.queryByText("Low availability")).toBeNull();
    expect(screen.queryByText("Sold out")).toBeNull();
  });

  it("uses the date-stamp fallback for a missing thumbnail", () => {
    const { container } = render(<EventRow event={event("capital-derby")} />);

    expect(container.querySelector('[data-slot="media-fallback"]')).not.toBeNull();
  });

  it("uses Concrete hover, a title underline, and an inset focus ring", () => {
    render(<EventRow event={event("mira-sol-night-bloom-tour")} />);

    const link = screen.getByRole("link");
    const title = screen.getByText("Mira Sol: Night Bloom Tour");

    expect(link.className).toContain("hover:bg-concrete");
    expect(link.className).toContain("focus-visible:-outline-offset-2");
    expect(title.className).toContain("group-hover:underline");
    expect(link.className).not.toMatch(/scale|translate|transition-transform/);
  });
});
