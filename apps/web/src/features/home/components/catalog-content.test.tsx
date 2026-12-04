import type { EventCatalogDto } from "@ticket-booking/types";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CatalogResult } from "@/features/home/lib/catalog-loader";
import { eventHref, browseHref, categoryHref } from "@/lib/routes";
import {
  announcements,
  catalogCategories,
  catalogTotal,
  copperLineRevue,
  emptyCatalog,
  eventsOnSale,
  featuredEvent,
  fullCatalog,
  lowAvailabilityEvent,
  northwestNightMarket,
  sableArcade,
} from "../../../test/fixtures/catalog";

const { loadHomeCatalog, loadCurrentDateMock } = vi.hoisted(() => ({
  loadHomeCatalog: vi.fn(),
  loadCurrentDateMock: vi.fn(),
}));

vi.mock("@/features/home/lib/catalog-loader", () => ({ loadHomeCatalog }));
vi.mock("@/lib/date/current-date-loader", () => ({ loadCurrentDate: loadCurrentDateMock }));

import { CatalogContent } from "./catalog-content";

const fixedNow = new Date("2025-01-01T12:00:00Z");

async function renderCatalogResult(catalogResult: CatalogResult) {
  loadHomeCatalog.mockResolvedValue(catalogResult);
  const result = render(await CatalogContent());

  expect(loadHomeCatalog).toHaveBeenCalledTimes(1);
  expect(loadHomeCatalog).toHaveBeenCalledWith();
  expect(loadCurrentDateMock).toHaveBeenCalledTimes(1);
  expect(loadCurrentDateMock).toHaveBeenCalledWith();

  return result;
}

async function renderCatalog(catalog: EventCatalogDto) {
  return renderCatalogResult({ status: "ready", data: catalog });
}

function sectionFor(name: string) {
  const section = screen.getByRole("heading", { name }).closest("section");

  if (!section) {
    throw new Error(`Missing section: ${name}`);
  }

  return section;
}

describe("CatalogContent", () => {
  beforeEach(() => {
    loadHomeCatalog.mockReset();
    loadCurrentDateMock.mockReset();
    loadCurrentDateMock.mockResolvedValue(fixedNow);
  });

  it("reads the cached catalog once and renders all DTO-backed regions", async () => {
    const { container } = await renderCatalog(fullCatalog);

    const nav = screen.getByRole("navigation", { name: "Categories" });
    expect(within(nav).getAllByRole("link")).toHaveLength(catalogCategories.length);
    catalogCategories.forEach((category) => {
      const link = screen.getByRole("link", { name: `${category.name} (${category.eventCount})` });

      expect(link.getAttribute("href")).toBe(categoryHref(category.slug));
    });

    const onSale = sectionFor("On sale now");
    expect(within(onSale).getByText(`${catalogTotal} events`)).toBeTruthy();
    expect(within(onSale).getAllByRole("link")).toHaveLength(eventsOnSale.length + 1);

    const rowList = onSale.querySelector("ul")!;

    expect(rowList.className).toContain("mt-6 flex flex-col gap-4 border-b");
    expect(rowList.className).not.toContain("space-y-4");
    expect(rowList.querySelectorAll("li")).toHaveLength(eventsOnSale.length);
    eventsOnSale.forEach((event) => {
      const row = screen.getByRole("link", { name: new RegExp(event.title) });

      expect(row.textContent).toContain(`${event.venue.name}, ${event.venue.city}`);
      expect(row.getAttribute("href")).toBe(eventHref(event.slug, event.id));
    });
    const lifecycleLabels = within(onSale).getAllByText("upcoming");
    expect(lifecycleLabels).toHaveLength(eventsOnSale.length);
    lifecycleLabels.forEach((label) => {
      expect(label.parentElement?.getAttribute("data-slot")).toBe("status-label");
      expect(label.parentElement?.getAttribute("data-variant")).toBe("upcoming");
    });
    expect(within(onSale).getAllByText("From").length).toBeGreaterThan(0);
    expect(within(onSale).getByText("$64")).toBeTruthy();
    expect(
      within(onSale)
        .getByRole("link", { name: `All ${catalogTotal} events` })
        .getAttribute("href"),
    ).toBe(browseHref());

    const justAnnounced = sectionFor("Just announced");
    const cards = within(justAnnounced).getAllByRole("link");
    expect(cards).toHaveLength(announcements.length);
    announcements.forEach((announcement) => {
      expect(
        within(justAnnounced).getByRole("link", { name: new RegExp(announcement.title) }),
      ).toBeTruthy();
    });
    expect(within(justAnnounced).getByText("$45")).toBeTruthy();
    expect(within(justAnnounced).getByText("$28")).toBeTruthy();
    expect(container.textContent).not.toContain("Something went wrong");
  });

  it("uses the shared cached current date for announcement card dates", async () => {
    await renderCatalog(fullCatalog);

    const justAnnounced = sectionFor("Just announced");

    expect(within(justAnnounced).getByText("Sat, Apr 3, 2027")).toBeTruthy();
    expect(within(justAnnounced).getByText("Sat, Apr 17, 2027")).toBeTruthy();
    expect(within(justAnnounced).getByText("Sat, May 8, 2027")).toBeTruthy();
    expect(within(justAnnounced).queryByText("Sat, Apr 3")).toBeNull();
  });

  it("renders featuredEvent as the hero with media, caption, and preload", async () => {
    const { container } = await renderCatalog(fullCatalog);

    const media = container.querySelector('[data-slot="hero-media"]');
    const caption = container.querySelector('[data-slot="hero-caption"]');
    const image = screen.getByRole("img", { name: featuredEvent.image.alt });

    expect(media?.querySelector('[data-ratio="hero"]')).not.toBeNull();
    expect(image.getAttribute("src")).toBe(featuredEvent.image.src);
    expect(image.getAttribute("data-preload")).toBe("true");
    expect(caption?.textContent).toContain(featuredEvent.title);
    expect(caption?.textContent).toContain(
      `${featuredEvent.venue.name}, ${featuredEvent.venue.city}`,
    );
    expect(caption?.textContent).toContain("Sat, Mar 13, 8:00 PM ET");
    expect(
      caption?.querySelector(`a[href="${eventHref(featuredEvent.slug, featuredEvent.id)}"]`),
    ).not.toBeNull();
  });

  it("falls back to events[0] when featuredEvent is null", async () => {
    await renderCatalog({ ...fullCatalog, featuredEvent: null });

    const caption = document.querySelector('[data-slot="hero-caption"]');

    expect(caption?.textContent).toContain(lowAvailabilityEvent.title);
    expect(caption?.textContent).not.toContain(featuredEvent.title);
  });

  it("falls back to announcements[0] when featured and on-sale events are empty", async () => {
    await renderCatalog({
      ...fullCatalog,
      featuredEvent: null,
      events: [],
      announcements: [sableArcade, copperLineRevue, northwestNightMarket],
    });

    const caption = document.querySelector('[data-slot="hero-caption"]');
    const heroImage = document.querySelector('[data-slot="hero-media"] img');

    expect(caption?.textContent).toContain(sableArcade.title);
    expect(heroImage?.getAttribute("src")).toBe(sableArcade.image.src);
    expect(heroImage?.getAttribute("data-preload")).toBe("true");
  });

  it("renders a Concrete hero media slot and no caption for an empty catalog", async () => {
    const { container } = await renderCatalog(emptyCatalog);

    const media = container.querySelector('[data-slot="hero-media"]');

    expect(media?.querySelector('[data-ratio="hero"]')).not.toBeNull();
    expect(media?.querySelector('[data-slot="media-fallback"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="hero-caption"]')).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(document.querySelector('[data-preload="true"]')).toBeNull();
  });

  it("renders normal empty states with one short line and one action, not error fallbacks", async () => {
    const { container } = await renderCatalog(emptyCatalog);

    expect(
      within(screen.getByRole("navigation", { name: "Categories" })).getByText(
        "No categories available yet.",
      ),
    ).toBeTruthy();
    expect(within(sectionFor("On sale now")).getByText("0 events")).toBeTruthy();

    const emptyStates = container.querySelectorAll('[data-slot="empty-state"]');

    expect(emptyStates).toHaveLength(2);

    const expected = [
      { title: "No events on sale yet", description: "Check back soon for tickets in your area." },
      { title: "Nothing just announced", description: "New announcements will appear here soon." },
    ];

    expected.forEach(({ title, description }, index) => {
      const state = emptyStates[index];

      expect(state?.querySelector(".type-display-3")?.textContent).toBe(title);
      const line = state?.querySelector(".type-small");
      expect(line?.textContent).toBe(description);
      expect(description.length).toBeLessThanOrEqual(52);
      expect(line?.className).toContain("max-w-[52ch]");
      expect(within(state as HTMLElement).getAllByRole("link")).toHaveLength(1);
      expect(
        within(state as HTMLElement)
          .getByRole("link", { name: "Browse events" })
          .getAttribute("href"),
      ).toBe(browseHref());
      expect(state?.querySelector("img, svg")).toBeNull();
    });

    expect(container.querySelector('[data-slot="catalog-unavailable"]')).toBeNull();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("omits prices and images that the DTO does not publish", async () => {
    const unpublishedAnnouncement = {
      ...northwestNightMarket,
      ticketing: { ...northwestNightMarket.ticketing, startingPriceMinor: undefined },
    };

    const { container } = await renderCatalog({
      ...fullCatalog,
      featuredEvent: null,
      events: [copperLineRevue],
      announcements: [unpublishedAnnouncement],
    });

    const card = within(sectionFor("Just announced")).getByRole("link", {
      name: new RegExp(unpublishedAnnouncement.title),
    });
    const venue = within(card).getByText(
      `${unpublishedAnnouncement.venue.name}, ${unpublishedAnnouncement.venue.city}`,
    );

    expect(container.textContent).not.toMatch(/\$\d/);
    expect(container.querySelectorAll('[data-slot="media-fallback"]').length).toBeGreaterThan(0);
    expect(Array.from(card.children).filter((child) => child.tagName === "SPAN")).toHaveLength(3);
    expect(card.lastElementChild).toBe(venue);
  });

  it("renders the unavailable state when the catalog read is unavailable", async () => {
    const message = "Catalog is temporarily unavailable.";
    const { container } = await renderCatalogResult({ status: "unavailable", message });

    expect(container.querySelector('[data-slot="catalog-unavailable"]')).not.toBeNull();
    expect(screen.getByRole("alert").textContent).toContain("Something went wrong");
    expect(screen.getByText(message)).toBeTruthy();
    expect(container.querySelector('[data-slot="hero-media-fallback"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="hero-caption-fallback"]')?.textContent).toContain(
      "Featured event unavailable",
    );
    expect(container.querySelector('[data-slot="categories-fallback"]')?.textContent).toContain(
      "Categories unavailable",
    );
    expect(container.querySelector('[data-slot="events-fallback"]')?.textContent).toContain(
      "Events unavailable",
    );
    expect(container.querySelector('[data-slot="announcements-fallback"]')?.textContent).toContain(
      "Announcements unavailable",
    );
    expect(screen.getByRole("heading", { name: "On sale now" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Just announced" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });
});
