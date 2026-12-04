import { describe, expect, it } from "vitest";

import { makeEventDetail } from "@/test/fixtures/event-detail";

import { resolveTicketAction } from "./ticket-action";

describe("resolveTicketAction", () => {
  it.each(["cancelled", "postponed", "ended"] as const)(
    "returns no purchase action for a %s event",
    (eventLifecycle) => {
      const event = makeEventDetail({ eventLifecycle });

      expect(resolveTicketAction(event)).toEqual({ kind: "none", label: null });
    },
  );

  it("returns find seats for an active event", () => {
    const event = makeEventDetail({ eventLifecycle: "upcoming" });

    expect(resolveTicketAction(event)).toEqual({
      kind: "find_seats",
      label: "Find seats",
    });
  });
});
