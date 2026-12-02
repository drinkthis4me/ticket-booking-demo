import { readWebSource } from "@/test/source";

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
    expect(eventHref("mira-sol", "6f1c2b9a-4d3e-4f5a-8b7c-1d2e3f4a5b6c")).toBe(
      "/events/mira-sol-6f1c2b9a-4d3e-4f5a-8b7c-1d2e3f4a5b6c",
    );
    expect(eventHref("night market", "6f1c2b9a-4d3e-4f5a-8b7c-1d2e3f4a5b6c")).toBe(
      "/events/night%20market-6f1c2b9a-4d3e-4f5a-8b7c-1d2e3f4a5b6c",
    );
    expect(venueHref("atlas-room")).toBe("/venues/atlas-room");
  });

  it("builds category and browse filters", () => {
    expect(categoryHref("concerts")).toBe("/events?category=concerts");
    expect(browseHref()).toBe("/events");
    expect(browseHref({ range: "this-week" })).toBe("/events?range=this-week");
  });

  it("builds search paths from an optional query", () => {
    expect(searchHref()).toBe("/events");
    expect(searchHref("   ")).toBe("/events");
    expect(searchHref("  jazz  ")).toBe("/events?search=jazz");
    expect(searchHref("R&B")).toBe("/events?search=R%26B");
  });
});

describe("route constant usage", () => {
  const linkSources = [
    "src/app/(home)/page.tsx",
    "src/features/home/components/category-tabs.tsx",
    "src/components/site-header/compact-header.tsx",
    "src/features/event/event-card.tsx",
    "src/features/event/event-row.tsx",
    "src/components/site-footer/site-footer.tsx",
    "src/components/site-header/site-header.tsx",
    "src/components/site-header/wordmark.tsx",
  ];

  it("keeps hrefs in link-bearing sources free of hardcoded paths", () => {
    for (const file of linkSources) {
      const source = readWebSource(file);

      expect(source, file).not.toMatch(/href=["'`]\//);
    }
  });
});
