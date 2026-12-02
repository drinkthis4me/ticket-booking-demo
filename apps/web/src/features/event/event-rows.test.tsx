import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { eventHref } from "@/lib/routes";
import { eventsOnSale, lowAvailabilityEvent, soldOutEvent } from "@/test/fixtures/catalog";

import { EventRows } from "./event-rows";

describe("EventRows", () => {
  it("renders a bordered flex list with one list item per event", () => {
    const { container } = render(<EventRows events={eventsOnSale} />);
    const list = container.querySelector("ul");

    expect(list?.className).toContain("border-ash");
    expect(list?.className).toContain("mt-6 flex flex-col gap-4 border-b");
    expect(list?.className).not.toContain("space-y-4");
    expect(list?.children).toHaveLength(eventsOnSale.length);
    expect(Array.from(list!.children).every((item) => item.tagName === "LI")).toBe(true);
    expect(screen.getAllByRole("link")).toHaveLength(eventsOnSale.length);
  });

  it("renders every event in input order with its own row link", () => {
    render(<EventRows events={eventsOnSale} />);
    const links = screen.getAllByRole("link");

    eventsOnSale.forEach((event, index) => {
      expect(links[index]!.getAttribute("href")).toBe(eventHref(event.slug, event.id));
      expect(links[index]!.textContent).toContain(event.title);
      expect(links[index]!.textContent).toContain(`${event.venue.name}, ${event.venue.city}`);
    });
  });

  it("renders an empty list when there are no events", () => {
    const { container } = render(<EventRows events={[]} />);

    expect(container.querySelectorAll("li")).toHaveLength(0);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("keys rows by event id so reordered events keep their own list items", () => {
    const { container, rerender } = render(
      <EventRows events={[lowAvailabilityEvent, soldOutEvent]} />,
    );
    const originalItems = Array.from(container.querySelector("ul")!.children);
    const firstLink = originalItems[0]!.querySelector("a");
    const secondLink = originalItems[1]!.querySelector("a");

    rerender(<EventRows events={[soldOutEvent, lowAvailabilityEvent]} />);
    const reorderedItems = Array.from(container.querySelector("ul")!.children);

    expect(reorderedItems).toHaveLength(2);
    expect(reorderedItems[0]).toBe(originalItems[1]);
    expect(reorderedItems[1]).toBe(originalItems[0]);
    expect(reorderedItems[0]!.querySelector("a")).toBe(secondLink);
    expect(reorderedItems[1]!.querySelector("a")).toBe(firstLink);
    expect(reorderedItems[0]!.querySelector("a")?.getAttribute("href")).toBe(
      eventHref(soldOutEvent.slug, soldOutEvent.id),
    );
    expect(reorderedItems[1]!.querySelector("a")?.getAttribute("href")).toBe(
      eventHref(lowAvailabilityEvent.slug, lowAvailabilityEvent.id),
    );
  });
});
