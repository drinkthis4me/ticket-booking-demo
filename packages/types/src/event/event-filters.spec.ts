import { describe, expect, it } from "vitest";
import { cityFilterOptionSchema, eventFiltersSchema } from "./event-filters";

const taipei = { value: "Taipei", label: "Taipei City" };
const kaohsiung = { value: "Kaohsiung", label: "Kaohsiung" };

describe("cityFilterOptionSchema", () => {
  it("accepts a non-empty value and label", () => {
    expect(cityFilterOptionSchema.parse(taipei)).toEqual(taipei);
  });

  it.each([
    ["empty value", { value: "", label: "Taipei" }],
    ["empty label", { value: "Taipei", label: "" }],
    ["missing value", { label: "Taipei" }],
    ["missing label", { value: "Taipei" }],
    ["non-string value", { value: 123, label: "Taipei" }],
    ["non-string label", { value: "Taipei", label: 123 }],
  ])("rejects an option with an %s", (_case, option) => {
    expect(cityFilterOptionSchema.safeParse(option).success).toBe(false);
  });

  it("does not retain unknown option properties", () => {
    expect(cityFilterOptionSchema.parse({ ...taipei, internalId: 1 })).toEqual(taipei);
  });
});

describe("eventFiltersSchema", () => {
  it("accepts an empty cities array", () => {
    expect(eventFiltersSchema.parse({ cities: [] })).toEqual({ cities: [] });
  });

  it("preserves valid city options in order", () => {
    const filters = { cities: [taipei, kaohsiung] };

    expect(eventFiltersSchema.parse(filters)).toEqual(filters);
  });

  it.each([
    ["missing cities", {}],
    ["non-array cities", { cities: "Taipei" }],
    ["invalid city option", { cities: [{ value: "Taipei", label: "" }] }],
  ])("rejects a payload with %s", (_case, payload) => {
    expect(eventFiltersSchema.safeParse(payload).success).toBe(false);
  });

  it("does not retain unknown top-level properties", () => {
    expect(eventFiltersSchema.parse({ cities: [taipei], generatedAt: "now" })).toEqual({
      cities: [taipei],
    });
  });
});
