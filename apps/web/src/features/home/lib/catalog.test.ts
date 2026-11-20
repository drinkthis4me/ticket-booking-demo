import { describe, expect, it } from "vitest";

import { availabilityStates, categorySlugs, homeCatalog, type EventSummary } from "./catalog";

function expectCompleteEvent(event: EventSummary) {
  expect(event.slug).toMatch(/^[a-z0-9-]+$/);
  expect(event.title.trim()).not.toBe("");
  expect(event.venue.trim()).not.toBe("");
  expect(event.city.trim()).not.toBe("");
  expect(categorySlugs).toContain(event.category);
  expect(event.currency).toBe("USD");
  expect(event.priceFromMinor).toBeGreaterThan(0);
  expect(Number.isNaN(Date.parse(event.startsAt))).toBe(false);
  expect(event.timeZone.startsWith("America/")).toBe(true);
  expect(() => new Intl.DateTimeFormat("en-US", { timeZone: event.timeZone })).not.toThrow();

  if (event.availability) {
    expect(availabilityStates).toContain(event.availability);
  }

  if (event.image) {
    expect(event.image.src.startsWith("https://images.unsplash.com/")).toBe(true);
    expect(event.image.alt.trim()).not.toBe("");
  }
}

describe("homeCatalog", () => {
  it("ships seven events, five categories, and three announcements", () => {
    expect(homeCatalog.events).toHaveLength(7);
    expect(homeCatalog.categories).toHaveLength(5);
    expect(homeCatalog.announcements).toHaveLength(3);
  });

  it("keeps the total equal to the category counts", () => {
    const counted = homeCatalog.categories.reduce((total, category) => total + category.count, 0);

    expect(counted).toBe(homeCatalog.totalEvents);
    expect(homeCatalog.totalEvents).toBe(275);
  });

  it("uses the labels and counts from the design brief", () => {
    expect(homeCatalog.categories).toEqual([
      { slug: "concerts", name: "Concerts", count: 128 },
      { slug: "comedy", name: "Comedy", count: 46 },
      { slug: "theater", name: "Theater", count: 31 },
      { slug: "sports", name: "Sports", count: 52 },
      { slug: "festivals", name: "Festivals", count: 18 },
    ]);
  });

  it("has unique event slugs and complete event records", () => {
    const slugs = homeCatalog.events.map((event) => event.slug);

    expect(new Set(slugs).size).toBe(slugs.length);
    homeCatalog.events.forEach(expectCompleteEvent);
  });

  it("keeps announcements tied to listed events", () => {
    const slugs = new Set(homeCatalog.events.map((event) => event.slug));

    homeCatalog.announcements.forEach((announcement) => {
      expect(slugs.has(announcement.slug)).toBe(true);
      expect(Number.isNaN(Date.parse(announcement.startsAt))).toBe(false);

      if (announcement.onSaleAt) {
        expect(Number.isNaN(Date.parse(announcement.onSaleAt))).toBe(false);
      }
    });
  });

  it("features an event from the same catalog", () => {
    expect(homeCatalog.events).toContain(homeCatalog.featured);
  });

  it("includes one event without an image so the fallback is exercised", () => {
    expect(homeCatalog.events.some((event) => !event.image)).toBe(true);
  });
});
