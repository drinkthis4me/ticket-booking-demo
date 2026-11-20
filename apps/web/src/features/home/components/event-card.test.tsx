import { readFileSync } from "node:fs";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { homeCatalog, type Announcement } from "@/features/home/lib/catalog";
import { eventHref } from "@/lib/routes";

import { EventCard } from "./event-card";

const published = homeCatalog.announcements[0] as Announcement;

describe("EventCard", () => {
  it("shows the published price for an announced event", () => {
    render(<EventCard announcement={published} />);

    const link = screen.getByRole("link", { name: /Sable Arcade/ });

    expect(link.getAttribute("href")).toBe(eventHref(published.slug));
    expect(link.textContent).toContain("Sat, Apr 3");
    expect(link.textContent).toContain("Harbor Lights Pavilion, Norfolk, VA");
    expect(link.textContent).toContain("$45");
    expect(link.textContent).not.toContain("On sale");
  });

  it("shows the on-sale date when no price is published", () => {
    render(
      <EventCard
        announcement={{
          ...published,
          priceFromMinor: undefined,
          onSaleAt: "2027-02-01T10:00:00-05:00",
        }}
      />,
    );

    expect(screen.getByText("On sale Feb 1")).toBeTruthy();
    expect(screen.queryByText("$45")).toBeNull();
  });

  it("changes only the title underline on hover", () => {
    const { container } = render(<EventCard announcement={published} />);

    const link = container.firstElementChild;
    const title = screen.getByText("Sable Arcade");
    const image = screen.getByRole("img", { name: published.image?.alt });

    expect(title.className).toContain("group-hover:underline");
    expect(link?.className).not.toMatch(/scale|translate|transition-transform|zoom/);
    expect(image.className).not.toMatch(/scale|transition|transform/);
  });
});

describe("EventCard source", () => {
  it("does not add image zoom or transforms", () => {
    const source = readFileSync("src/features/home/components/event-card.tsx", "utf8");

    expect(source).not.toMatch(/group-hover:scale|transition-transform|object-zoom/);
  });
});
