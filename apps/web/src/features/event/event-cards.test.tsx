import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { eventHref } from "@/lib/routes";
import {
  announcements,
  copperLineRevue,
  northwestNightMarket,
  sableArcade,
} from "@/test/fixtures/catalog";

import { EventCards } from "./event-cards";

const now = new Date("2026-11-18T12:00:00Z");

describe("EventCards", () => {
  it("renders a responsive grid with one card per announcement", () => {
    const { container } = render(<EventCards events={announcements} now={now} />);
    const grid = container.firstElementChild;

    expect(grid?.tagName).toBe("DIV");
    expect(grid?.className).toContain("mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3");
    expect(grid?.children).toHaveLength(announcements.length);
    expect(Array.from(grid!.children).every((child) => child.tagName === "A")).toBe(true);
    expect(screen.getAllByRole("link")).toHaveLength(announcements.length);
  });

  it("renders every announcement in input order with its own card link", () => {
    render(<EventCards events={announcements} now={now} />);
    const links = screen.getAllByRole("link");

    announcements.forEach((announcement, index) => {
      expect(links[index]!.getAttribute("href")).toBe(
        eventHref(announcement.slug, announcement.id),
      );
      expect(links[index]!.textContent).toContain(announcement.title);
      expect(links[index]!.textContent).toContain(
        `${announcement.venue.name}, ${announcement.venue.city}`,
      );
    });
  });

  it("passes the supplied reference date through to every card", () => {
    render(<EventCards events={announcements} now={new Date("2025-01-01T12:00:00Z")} />);

    expect(screen.getByText("Sat, Apr 3, 2027")).toBeTruthy();
    expect(screen.getByText("Sat, Apr 17, 2027")).toBeTruthy();
    expect(screen.getByText("Sat, May 8, 2027")).toBeTruthy();
    expect(screen.queryByText("Sat, Apr 3")).toBeNull();
  });

  it("renders an empty grid when there are no announcements", () => {
    const { container } = render(<EventCards events={[]} now={now} />);

    expect(container.firstElementChild?.children).toHaveLength(0);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("keys cards by event id so reordered announcements keep their own links", () => {
    const { container, rerender } = render(
      <EventCards events={[sableArcade, copperLineRevue]} now={now} />,
    );
    const originalCards = Array.from(container.firstElementChild!.children);
    const firstLink = originalCards[0];
    const secondLink = originalCards[1];

    rerender(<EventCards events={[copperLineRevue, sableArcade]} now={now} />);
    const reorderedCards = Array.from(container.firstElementChild!.children);

    expect(reorderedCards).toHaveLength(2);
    expect(reorderedCards[0]).toBe(secondLink);
    expect(reorderedCards[1]).toBe(firstLink);
    expect(reorderedCards[0]!.getAttribute("href")).toBe(
      eventHref(copperLineRevue.slug, copperLineRevue.id),
    );
    expect(reorderedCards[1]!.getAttribute("href")).toBe(
      eventHref(sableArcade.slug, sableArcade.id),
    );
  });

  it("renders card content including the image fallback for an empty image source", () => {
    const { container } = render(<EventCards events={[northwestNightMarket]} now={now} />);

    expect(container.querySelector('[data-slot="media-fallback"]')?.textContent).toContain(
      "Sat, May 8",
    );
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("link", { name: /Northwest Night Market/ }).textContent).toContain(
      "$28",
    );
  });
});
