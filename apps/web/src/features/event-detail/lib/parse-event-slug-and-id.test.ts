import { describe, expect, it } from "vitest";

import { parseEventSlugAndId } from "./parse-event-slug-and-id";

const ID = "3f3a9a1e-6c2d-4f8b-9a12-7d5e0b2c4f60";

describe("parseEventSlugAndId", () => {
  it("splits a canonical slug and trailing UUIDv4", () => {
    expect(parseEventSlugAndId(`mira-sol-${ID}`)).toEqual({ id: ID, slug: "mira-sol" });
  });

  it("accepts an id-only segment with an empty slug hint", () => {
    expect(parseEventSlugAndId(ID)).toEqual({ id: ID, slug: "" });
  });

  it("keeps hyphens that belong to the slug", () => {
    expect(parseEventSlugAndId(`mira-sol-night-bloom-tour-${ID}`)).toEqual({
      id: ID,
      slug: "mira-sol-night-bloom-tour",
    });
  });

  it("preserves spaces in a decoded slug hint", () => {
    expect(parseEventSlugAndId(`night market-${ID}`)).toEqual({
      id: ID,
      slug: "night market",
    });
  });

  it("does not decode a percent-encoded slug hint", () => {
    // Next.js delivers decoded dynamic params; the raw parser leaves escapes
    // untouched, and the page later redirects to the canonical API slug.
    expect(parseEventSlugAndId(`night%20market-${ID}`)).toEqual({
      id: ID,
      slug: "night%20market",
    });
  });

  it.each([
    ["empty segment", ""],
    ["slug without an id", "mira-sol"],
    ["malformed id", "mira-sol-not-a-uuid"],
    ["truncated id", `mira-sol-${ID.slice(0, -1)}`],
  ])("returns null for a %s", (_label, segment) => {
    expect(parseEventSlugAndId(segment)).toBeNull();
  });

  it("rejects a UUID that is not the trailing segment", () => {
    expect(parseEventSlugAndId(`${ID}-mira-sol`)).toBeNull();
    expect(parseEventSlugAndId(`${ID}-`)).toBeNull();
  });

  it("rejects a trailing UUID without the slug separator", () => {
    expect(parseEventSlugAndId(`mira-sol${ID}`)).toBeNull();
  });

  it("rejects a non-v4 UUID even though it is UUID-shaped", () => {
    expect(parseEventSlugAndId("mira-sol-a8098c1a-f86e-11da-bd1a-00112444be1e")).toBeNull();
  });
});
