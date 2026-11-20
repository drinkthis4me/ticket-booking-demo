import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SiteFooter } from "@/components/site-footer/site-footer";
import { SiteHeader } from "@/components/site-header/site-header";
import { trustStatements } from "@/features/home/components/trust-strip";
import { homeCatalog } from "@/features/home/lib/catalog";
import { formatEventDateTime } from "@/lib/format";
import { browseHref, eventHref } from "@/lib/routes";

import HomePage from "./page";

const FOLLOWING = 4;

function renderHome() {
  return render(
    <>
      <SiteHeader />
      <main id="main">
        <HomePage />
      </main>
      <SiteFooter />
    </>,
  );
}

function sectionFor(name: string) {
  const section = screen.getByRole("heading", { name }).closest("section");

  if (!section) {
    throw new Error(`Missing section: ${name}`);
  }

  return section;
}

describe("HomePage", () => {
  it("renders the hero copy, actions, and one H1", () => {
    renderHome();

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("The seat is yours.");
    expect(
      screen.getByText(
        "Concerts, comedy, theater, and the games that matter, sold straight from the box office.",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Browse events" }).getAttribute("href")).toBe(
      browseHref(),
    );
    expect(screen.getByRole("link", { name: /See what.s on this week/ }).getAttribute("href")).toBe(
      browseHref({ range: "this-week" }),
    );
  });

  it("uses the 5/7, 4/4, stacked hero split and keeps the caption below the image", () => {
    renderHome();

    const copy = document.querySelector('[data-slot="hero-copy"]');
    const media = document.querySelector('[data-slot="hero-media"]');
    const caption = media?.querySelector('[data-slot="hero-caption"]');
    const featured = homeCatalog.featured;

    expect(copy?.className).toContain("col-span-4");
    expect(copy?.className).toContain("md:col-span-4");
    expect(copy?.className).toContain("lg:col-span-5");
    expect(media?.className).toContain("lg:col-span-7");
    expect(caption?.previousElementSibling?.getAttribute("data-ratio")).toBe("hero");
    expect(caption?.textContent).toContain(
      formatEventDateTime(featured.startsAt, featured.timeZone),
    );
    expect(caption?.textContent).toContain(featured.title);
    expect(caption?.textContent).toContain(`${featured.venue}, ${featured.city}`);
    expect(document.querySelectorAll('[data-preload="true"]')).toHaveLength(1);
  });

  it("renders the category tabs with catalog counts and one active tab", () => {
    renderHome();

    const nav = screen.getByRole("navigation", { name: "Categories" });
    const tabs = within(nav).getAllByRole("link");

    expect(tabs).toHaveLength(homeCatalog.categories.length);
    homeCatalog.categories.forEach((category, index) => {
      const tab = tabs[index];

      expect(tab?.textContent).toContain(category.name);
      expect(tab?.textContent).toContain(`(${category.count})`);
    });

    const current = tabs.filter((tab) => tab.getAttribute("aria-current") === "page");
    expect(current).toHaveLength(1);
    expect(current[0]?.textContent).toContain("Concerts");
  });

  it("lists every event row with its href, total, and data-backed availability", () => {
    renderHome();

    const section = sectionFor("On sale now");

    expect(within(section).getByText(`${homeCatalog.totalEvents} events`)).toBeTruthy();

    const rows = section.querySelectorAll('a[href^="/events/"]');
    expect(rows).toHaveLength(homeCatalog.events.length);
    homeCatalog.events.forEach((event) => {
      expect(section.querySelector(`a[href="${eventHref(event.slug)}"]`)).not.toBeNull();
    });

    expect(within(section).getAllByText("Low availability")).toHaveLength(1);
    expect(within(section).getAllByText("Sold out")).toHaveLength(1);
    expect(within(section).getByText("Sold out").className).toContain("text-slate");

    const noAvailability = section.querySelector(
      `a[href="${eventHref("the-lantern-room-winter-program")}"]`,
    );
    expect(noAvailability?.textContent).not.toContain("availability");

    expect(
      within(section)
        .getByRole("link", { name: `All ${homeCatalog.totalEvents} events` })
        .getAttribute("href"),
    ).toBe(browseHref());
  });

  it("renders the just-announced cards in a 1/2/3-up grid", () => {
    renderHome();

    const section = sectionFor("Just announced");
    const grid = section.querySelector(".grid");
    const cards = section.querySelectorAll('a[href^="/events/"]');

    expect(cards).toHaveLength(homeCatalog.announcements.length);
    homeCatalog.announcements.forEach((announcement) => {
      expect(section.querySelector(`a[href="${eventHref(announcement.slug)}"]`)).not.toBeNull();
    });
    expect(grid?.className).toContain("grid-cols-1");
    expect(grid?.className).toContain("md:grid-cols-2");
    expect(grid?.className).toContain("lg:grid-cols-3");
  });

  it("renders the three trust statements after the cards and before the footer", () => {
    renderHome();

    const cards = sectionFor("Just announced");
    const trust = screen.getByText(trustStatements[0]).closest("section");
    const footer = screen.getByRole("contentinfo");

    trustStatements.forEach((statement) => {
      expect(screen.getByText(statement)).toBeTruthy();
    });

    expect(trust).not.toBeNull();
    expect(cards.compareDocumentPosition(trust as Node) & FOLLOWING).toBeTruthy();
    expect((trust as Node).compareDocumentPosition(footer) & FOLLOWING).toBeTruthy();
  });

  it("uses the date-stamp fallback when an event has no image", () => {
    renderHome();

    const section = sectionFor("On sale now");
    const row = section.querySelector(`a[href="${eventHref("capital-derby")}"]`);

    expect(row?.querySelector('[data-slot="media-fallback"]')).not.toBeNull();
  });

  it("keeps one banner, main, and contentinfo with the footer groups present", () => {
    renderHome();

    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getAllByRole("contentinfo")).toHaveLength(1);

    const footer = screen.getByRole("contentinfo");
    ["Events", "Venues", "Support", "LiveTickets"].forEach((group) => {
      expect(within(footer).getByRole("heading", { name: group })).toBeTruthy();
    });
    expect(within(footer).getByLabelText("Presale codes and on-sale dates")).toBeTruthy();
  });

  it("orders headings without skipping back above the H1", () => {
    const { container } = renderHome();
    const headings = Array.from(container.querySelectorAll("h1, h2"));

    expect(headings[0]?.tagName).toBe("H1");
    expect(headings.filter((heading) => heading.tagName === "H1")).toHaveLength(1);
    expect(headings.slice(1).every((heading) => heading.tagName === "H2")).toBe(true);
  });
});
