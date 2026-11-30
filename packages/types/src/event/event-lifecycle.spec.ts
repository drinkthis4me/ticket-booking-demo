import { describe, expect, it } from "vitest";
import { EVENT_LIFECYCLE, eventLifecycleSchema } from "./index";

describe("EVENT_LIFECYCLE", () => {
  it("includes postponed alongside the other lifecycle states", () => {
    expect(Object.values(EVENT_LIFECYCLE).sort()).toEqual(
      ["cancelled", "ended", "ongoing", "postponed", "upcoming"].sort(),
    );
  });
});

describe("eventLifecycleSchema", () => {
  it.each(Object.values(EVENT_LIFECYCLE))("accepts %s", (lifecycle) => {
    expect(eventLifecycleSchema.parse(lifecycle)).toBe(lifecycle);
  });

  it.each(["delayed", "rescheduled", "", "Upcoming", "POSTPONED"])(
    "rejects the unknown value %s",
    (lifecycle) => {
      expect(eventLifecycleSchema.safeParse(lifecycle).success).toBe(false);
    },
  );
});
