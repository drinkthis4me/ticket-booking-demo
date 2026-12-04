import type { CategorySlug } from "@ticket-booking/types";
import { describe, expect, it } from "vitest";

import { BROWSE_CATEGORIES, categoryLabel } from "./constants";

describe("BROWSE_CATEGORIES", () => {
  it("derives browse categories from the shared category slugs", () => {
    expect(BROWSE_CATEGORIES).toEqual([
      { value: "concerts", label: "Concerts" },
      { value: "comedy", label: "Comedy" },
      { value: "theater", label: "Theater" },
      { value: "sports", label: "Sports" },
      { value: "festivals", label: "Festivals" },
    ]);
  });
});

describe("categoryLabel", () => {
  it("returns the display name for a known slug", () => {
    expect(categoryLabel("festivals")).toBe("Festivals");
  });

  it("capitalizes an unknown slug as a fallback", () => {
    expect(categoryLabel("unknown" as CategorySlug)).toBe("Unknown");
  });
});
