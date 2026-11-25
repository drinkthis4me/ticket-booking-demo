import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { browseHref, categoryHref, eventHref, routes, searchHref, venueHref } from "./routes";

describe("routes", () => {
  it("exposes root-relative destinations", () => {
    expect(routes.home).toBe("/");

    for (const value of Object.values(routes)) {
      expect(value.startsWith("/")).toBe(true);
      expect(value.startsWith("//")).toBe(false);
    }
  });

  it("builds encoded event and venue detail paths", () => {
    expect(eventHref("mira-sol")).toBe("/events/mira-sol");
    expect(eventHref("night market")).toBe("/events/night%20market");
    expect(venueHref("atlas-room")).toBe("/venues/atlas-room");
  });

  it("builds category and browse filters", () => {
    expect(categoryHref("concerts")).toBe("/events?category=concerts");
    expect(browseHref()).toBe("/events");
    expect(browseHref({ range: "this-week" })).toBe("/events?range=this-week");
  });

  it("builds search paths from an optional query", () => {
    expect(searchHref()).toBe("/search");
    expect(searchHref("   ")).toBe("/search");
    expect(searchHref("  jazz  ")).toBe("/search?q=jazz");
    expect(searchHref("R&B")).toBe("/search?q=R%26B");
  });
});

describe("route constant usage", () => {
  const linkSources = [
    "src/app/(home)/page.tsx",
    "src/features/home/components/category-tabs.tsx",
    "src/components/site-header/compact-header.tsx",
    "src/features/home/components/event-card.tsx",
    "src/features/home/components/event-row.tsx",
    "src/components/site-footer/site-footer.tsx",
    "src/components/site-header/site-header.tsx",
    "src/components/site-header/wordmark.tsx",
  ];

  it("keeps hrefs in link-bearing sources free of hardcoded paths", () => {
    for (const file of linkSources) {
      const source = readFileSync(file, "utf8");

      expect(source, file).not.toMatch(/href=["'`]\//);
    }
  });
});
