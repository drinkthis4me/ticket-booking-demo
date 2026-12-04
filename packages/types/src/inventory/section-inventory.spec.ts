import { describe, expect, it } from "vitest";
import { sectionInventorySchema } from "./section-inventory";

const VALID_ID = "11111111-1111-4111-8111-111111111111";

function parseSection(input: unknown) {
  return sectionInventorySchema.parse(input);
}

describe("sectionInventorySchema", () => {
  it("accepts a section with only the required fields and leaves the optionals undefined", () => {
    const section = parseSection({
      id: VALID_ID,
      name: "Main Floor",
      capacity: 120,
      availability: "available",
    });

    expect(section).toEqual({
      id: VALID_ID,
      name: "Main Floor",
      capacity: 120,
      availability: "available",
    });
    expect(section.priceMinor).toBeUndefined();
    expect(section.remainingCount).toBeUndefined();
  });

  it.each(["not_available", "available", "low", "temporarily_unavailable", "sold_out"] as const)(
    "accepts the %s availability value",
    (availability) => {
      const section = parseSection({
        id: VALID_ID,
        name: "Balcony",
        capacity: 0,
        availability,
      });

      expect(section.availability).toBe(availability);
    },
  );

  it("accepts explicit non-negative prices and exact counts, including zero", () => {
    const section = parseSection({
      id: VALID_ID,
      name: "Standing",
      priceMinor: 0,
      capacity: 0,
      availability: "sold_out",
      remainingCount: 0,
    });

    expect(section.priceMinor).toBe(0);
    expect(section.remainingCount).toBe(0);
  });

  it.each([
    ["a missing id", { name: "Main", capacity: 1, availability: "available" }],
    ["a missing name", { id: VALID_ID, capacity: 1, availability: "available" }],
    ["a missing capacity", { id: VALID_ID, name: "Main", availability: "available" }],
    ["a missing availability", { id: VALID_ID, name: "Main", capacity: 1 }],
    [
      "a non-v4 UUID",
      {
        id: "11111111-1111-1111-1111-111111111111",
        name: "Main",
        capacity: 1,
        availability: "available",
      },
    ],
    [
      "a slug instead of a UUID",
      { id: "main-floor", name: "Main", capacity: 1, availability: "available" },
    ],
    [
      "an unknown availability",
      { id: VALID_ID, name: "Main", capacity: 1, availability: "limited" },
    ],
    [
      "a negative price",
      { id: VALID_ID, name: "Main", capacity: 1, availability: "available", priceMinor: -1 },
    ],
    [
      "a fractional price",
      { id: VALID_ID, name: "Main", capacity: 1, availability: "available", priceMinor: 10.5 },
    ],
    [
      "a negative capacity",
      { id: VALID_ID, name: "Main", capacity: -1, availability: "available" },
    ],
    [
      "a fractional capacity",
      { id: VALID_ID, name: "Main", capacity: 1.5, availability: "available" },
    ],
    [
      "a negative remaining count",
      { id: VALID_ID, name: "Main", capacity: 1, availability: "available", remainingCount: -1 },
    ],
    [
      "a fractional remaining count",
      { id: VALID_ID, name: "Main", capacity: 1, availability: "available", remainingCount: 1.5 },
    ],
  ])("rejects %s", (_case, input) => {
    expect(sectionInventorySchema.safeParse(input).success).toBe(false);
  });
});
