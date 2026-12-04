import { use } from "react";
import { act, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CatalogResult } from "@/features/home/lib/catalog-loader";
import { SiteFooter } from "@/components/site-footer/site-footer";
import { SiteHeader } from "@/components/site-header/site-header";
import { trustStatements } from "@/features/home/components/trust-strip";
import { formatEventDateTime } from "@/lib/format";
import { browseHref, eventHref } from "@/lib/routes";
import { renderWithAuthStore } from "@/test/auth-store-test-utils";
import {
  catalogTotal,
  eventsOnSale,
  featuredEvent,
  fullCatalog,
  notAvailableEvent,
} from "../../test/fixtures/catalog";

const { loadHomeCatalog, loadCurrentDateMock } = vi.hoisted(() => ({
  loadHomeCatalog: vi.fn(),
  loadCurrentDateMock: vi.fn(),
}));

vi.mock("@/features/home/lib/catalog-loader", () => ({ loadHomeCatalog }));
vi.mock("@/lib/date/current-date-loader", () => ({ loadCurrentDate: loadCurrentDateMock }));

// Turn the async Server Component into a Suspense-compatible child for RTL.
vi.mock("@/features/home/components/catalog-content", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/home/components/catalog-content")>();

  return {
    CatalogContent: () => {
      const content = actual.CatalogContent();
      content.catch(() => undefined);
      return use(content);
    },
  };
});

import HomePage from "./page";

const FOLLOWING = 4;
const fixedNow = new Date("2025-01-01T12:00:00Z");

let catalogResult: Promise<CatalogResult>;

function readyCatalog(): CatalogResult {
  return { status: "ready", data: fullCatalog };
}

function unavailableCatalog(message: string): CatalogResult {
  return { status: "unavailable", message };
}

function sectionFor(name: string) {
  const section = screen.getByRole("heading", { name }).closest("section");

  if (!section) {
    throw new Error(`Missing section: ${name}`);
  }

  return section;
}

async function renderHome() {
  const page = await HomePage();
  let view!: ReturnType<typeof renderWithAuthStore>;

  await act(async () => {
    view = renderWithAuthStore(
      <>
        <SiteHeader />
        <main id="main">{page}</main>
        <SiteFooter />
      </>,
    );
  });

  return view;
}

describe("HomePage", () => {
  beforeEach(() => {
    loadHomeCatalog.mockReset();
    loadCurrentDateMock.mockReset();
    loadCurrentDateMock.mockResolvedValue(fixedNow);
    catalogResult = Promise.resolve(readyCatalog());
    loadHomeCatalog.mockImplementation(() => catalogResult);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the hero copy, actions, and one H1", async () => {
    await renderHome();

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

  it("uses the 5/7, 4/4, stacked hero split with the DTO caption below the image", async () => {
    await renderHome();

    const copy = document.querySelector('[data-slot="hero-copy"]');
    const media = document.querySelector('[data-slot="hero-media"]');
    const caption = media?.querySelector('[data-slot="hero-caption"]');

    expect(copy?.className).toContain("col-span-4");
    expect(copy?.className).toContain("md:col-span-4");
    expect(copy?.className).toContain("lg:col-span-5");
    expect(media?.className).toContain("lg:col-span-7");
    expect(caption?.previousElementSibling?.getAttribute("data-ratio")).toBe("hero");
    expect(caption?.textContent).toContain(
      formatEventDateTime(featuredEvent.startsAt, featuredEvent.timeZone),
    );
    expect(caption?.textContent).toContain(featuredEvent.title);
    expect(caption?.textContent).toContain(
      `${featuredEvent.venue.name}, ${featuredEvent.venue.city}`,
    );
    expect(document.querySelectorAll('[data-preload="true"]')).toHaveLength(1);
  });

  it("renders category tabs with catalog counts and one active tab", async () => {
    await renderHome();

    const nav = screen.getByRole("navigation", { name: "Categories" });
    const tabs = within(nav).getAllByRole("link");
    const current = tabs.filter((tab) => tab.getAttribute("aria-current") === "page");

    expect(tabs.length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "Concerts (128)" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Comedy (46)" })).toBeTruthy();
    expect(current).toHaveLength(1);
    expect(current[0]?.textContent).toContain("Concerts");
  });

  it("lists every event row from the catalog with its price and availability", async () => {
    await renderHome();

    const section = sectionFor("On sale now");

    expect(within(section).getByText(`${catalogTotal} events`)).toBeTruthy();

    const rows = section.querySelectorAll('a[href^="/events/"]');
    expect(rows).toHaveLength(eventsOnSale.length);

    eventsOnSale.forEach((event) => {
      expect(section.querySelector(`a[href="${eventHref(event.slug, event.id)}"]`)).not.toBeNull();
    });
    const lifecycleLabels = within(section).getAllByText("upcoming");
    expect(lifecycleLabels).toHaveLength(eventsOnSale.length);
    lifecycleLabels.forEach((label) => {
      expect(label.parentElement?.getAttribute("data-slot")).toBe("status-label");
      expect(label.parentElement?.getAttribute("data-variant")).toBe("upcoming");
    });

    const noPrice = section.querySelector(
      `a[href="${eventHref(notAvailableEvent.slug, notAvailableEvent.id)}"]`,
    );
    expect(noPrice?.textContent).not.toMatch(/\$/);

    expect(
      within(section)
        .getByRole("link", { name: `All ${catalogTotal} events` })
        .getAttribute("href"),
    ).toBe(browseHref());
  });

  it("renders the just-announced cards in a 1/2/3-up grid", async () => {
    await renderHome();

    const section = sectionFor("Just announced");
    const grid = section.querySelector(".grid");
    const cards = section.querySelectorAll('a[href^="/events/"]');

    expect(cards).toHaveLength(fullCatalog.announcements.length);
    fullCatalog.announcements.forEach((announcement) => {
      expect(
        section.querySelector(`a[href="${eventHref(announcement.slug, announcement.id)}"]`),
      ).not.toBeNull();
    });
    expect(grid?.className).toContain("grid-cols-1");
    expect(grid?.className).toContain("md:grid-cols-2");
    expect(grid?.className).toContain("lg:grid-cols-3");
  });

  it("reads the shared cached current date and uses it for announcement dates", async () => {
    await renderHome();

    expect(loadCurrentDateMock).toHaveBeenCalled();
    expect(loadCurrentDateMock).toHaveBeenCalledWith();

    const justAnnounced = sectionFor("Just announced");

    expect(within(justAnnounced).getByText("Sat, Apr 3, 2027")).toBeTruthy();
    expect(within(justAnnounced).getByText("Sat, Apr 17, 2027")).toBeTruthy();
    expect(within(justAnnounced).getByText("Sat, May 8, 2027")).toBeTruthy();
    expect(within(justAnnounced).queryByText("Sat, Apr 3")).toBeNull();
  });

  it("renders the trust statements after the cards and before the footer", async () => {
    await renderHome();

    const cards = sectionFor("Just announced");
    const trust = screen.getByText(trustStatements[0] as string).closest("section");
    const footer = screen.getByRole("contentinfo");

    trustStatements.forEach((statement) => {
      expect(screen.getByText(statement)).toBeTruthy();
    });

    expect(trust).not.toBeNull();
    expect(cards.compareDocumentPosition(trust as Node) & FOLLOWING).toBeTruthy();
    expect((trust as Node).compareDocumentPosition(footer) & FOLLOWING).toBeTruthy();
  });

  it("uses the date-stamp fallback when a catalog event has no image", async () => {
    await renderHome();

    const row = sectionFor("On sale now").querySelector(
      `a[href="${eventHref(notAvailableEvent.slug, notAvailableEvent.id)}"]`,
    );

    expect(row?.querySelector('[data-slot="media-fallback"]')).not.toBeNull();
  });

  it("keeps one banner, main, and contentinfo with the footer groups present", async () => {
    await renderHome();

    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getAllByRole("contentinfo")).toHaveLength(1);

    const footer = screen.getByRole("contentinfo");
    ["Events", "Venues", "Support", "LiveTickets"].forEach((group) => {
      expect(within(footer).getByRole("heading", { name: group })).toBeTruthy();
    });
    expect(within(footer).getByLabelText("Presale codes and on-sale dates")).toBeTruthy();
  });

  it("orders headings without skipping back above the H1", async () => {
    const { container } = await renderHome();
    const headings = Array.from(container.querySelectorAll("h1, h2"));

    expect(headings[0]?.tagName).toBe("H1");
    expect(headings.filter((heading) => heading.tagName === "H1")).toHaveLength(1);
    expect(headings.slice(1).every((heading) => heading.tagName === "H2")).toBe(true);
  });

  it("shows fallbacks only in the catalog regions when the catalog is unavailable", async () => {
    catalogResult = Promise.resolve(unavailableCatalog("Catalog is temporarily unavailable."));

    await renderHome();

    expect(await screen.findByText("Something went wrong")).toBeTruthy();
    expect(screen.getByText("Catalog is temporarily unavailable.")).toBeTruthy();
    expect(screen.getByText("Featured event unavailable")).toBeTruthy();
    expect(screen.getByText("Categories unavailable")).toBeTruthy();
    expect(screen.getByText("Events unavailable")).toBeTruthy();
    expect(screen.getByText("Announcements unavailable")).toBeTruthy();

    expect(document.querySelector('[data-slot="catalog-unavailable"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="hero-media-fallback"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="hero-caption-fallback"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="categories-fallback"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="events-fallback"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="announcements-fallback"]')).not.toBeNull();

    expect(screen.getByText("The seat is yours.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Browse events" })).toBeTruthy();
    trustStatements.forEach((statement) => {
      expect(screen.getByText(statement)).toBeTruthy();
    });
    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getAllByRole("contentinfo")).toHaveLength(1);

    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(document.querySelector('[data-slot="home-error"]')).toBeNull();
    expect(screen.queryByText("We couldn’t load this page.")).toBeNull();
    expect(screen.queryByText("Something unexpected happened. Please try again.")).toBeNull();
  });

  it("shows the section-shaped skeleton while the catalog is pending", async () => {
    let resolveCatalog!: (value: CatalogResult) => void;
    catalogResult = new Promise<CatalogResult>((resolve) => {
      resolveCatalog = resolve;
    });

    await renderHome();

    expect(document.querySelector('[data-slot="catalog-skeleton"]')).not.toBeNull();
    expect(screen.getByText("The seat is yours.")).toBeTruthy();

    await act(async () => {
      resolveCatalog(readyCatalog());
    });

    expect(await screen.findByText("Mira Sol: Night Bloom Tour")).toBeTruthy();
    expect(document.querySelector('[data-slot="catalog-skeleton"]')).toBeNull();
  });
});
