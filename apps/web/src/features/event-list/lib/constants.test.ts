import type { CategorySlug } from "@ticket-booking/types";
import { describe, expect, it } from "vitest";

import { BROWSE_CATEGORIES, BROWSE_CITIES, categoryName } from "./constants";

describe("BROWSE_CITIES", () => {
  it("uses the static city list until a cities endpoint is available", () => {
    expect(BROWSE_CITIES).toEqual(["Taipei", "Kaohsiung"]);
  });
});

describe("BROWSE_CATEGORIES", () => {
  it("uses the static category list until a categories endpoint is available", () => {
    expect(BROWSE_CATEGORIES).toEqual([
      { slug: "concerts", name: "Concerts" },
      { slug: "comedy", name: "Comedy" },
      { slug: "theater", name: "Theater" },
      { slug: "sports", name: "Sports" },
      { slug: "festivals", name: "Festivals" },
    ]);
  });
});

describe("categoryName", () => {
  it("returns the display name for a known slug", () => {
    expect(categoryName("festivals")).toBe("Festivals");
  });

  it("falls back to the slug when the slug is unknown", () => {
    expect(categoryName("unknown" as CategorySlug)).toBe("unknown");
  });
});
