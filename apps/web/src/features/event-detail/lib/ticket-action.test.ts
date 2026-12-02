import { describe, expect, it } from "vitest";

import { makeEventDetail } from "@/test/fixtures/event-detail";

import { resolveTicketAction } from "./ticket-action";

describe("resolveTicketAction", () => {
  it.each(["cancelled", "postponed"] as const)(
    "returns no purchase action for a %s event even when inventory is available",
    (eventLifecycle) => {
      const event = makeEventDetail({
        eventLifecycle,
        ticketing: {
          availability: "available",
          waitlistEnabled: true,
          reminderEnabled: true,
        },
      });

      expect(resolveTicketAction(event)).toEqual({ kind: "none", label: null });
    },
  );

  it("joins the waitlist for a sold out event when the waitlist is enabled", () => {
    const event = makeEventDetail({
      ticketing: { availability: "sold_out", waitlistEnabled: true },
    });

    expect(resolveTicketAction(event)).toEqual({
      kind: "join_waitlist",
      label: "Join waitlist",
    });
  });

  it("returns no action for a sold out event without a waitlist", () => {
    const event = makeEventDetail({
      ticketing: { availability: "sold_out", waitlistEnabled: false },
    });

    expect(resolveTicketAction(event)).toEqual({ kind: "none", label: null });
  });

  it("sets a reminder for a not-available event when reminders are enabled", () => {
    const event = makeEventDetail({
      ticketing: { availability: "not_available", reminderEnabled: true },
    });

    expect(resolveTicketAction(event)).toEqual({
      kind: "set_reminder",
      label: "Set reminder",
    });
  });

  it("returns no action for a not-available event without reminders", () => {
    const event = makeEventDetail({
      ticketing: { availability: "not_available", reminderEnabled: false },
    });

    expect(resolveTicketAction(event)).toEqual({ kind: "none", label: null });
  });

  it.each(["available", "low"] as const)("finds seats for %s inventory", (availability) => {
    const event = makeEventDetail({ ticketing: { availability } });

    expect(resolveTicketAction(event)).toEqual({
      kind: "find_seats",
      label: "Find seats",
    });
  });

  it("returns no action for temporarily unavailable inventory", () => {
    const event = makeEventDetail({ ticketing: { availability: "temporarily_unavailable" } });

    expect(resolveTicketAction(event)).toEqual({ kind: "none", label: null });
  });

  it("returns no action for an ended event", () => {
    const event = makeEventDetail({
      eventLifecycle: "ended",
      ticketing: { availability: "available", waitlistEnabled: true, reminderEnabled: true },
    });

    expect(resolveTicketAction(event)).toEqual({ kind: "none", label: null });
  });
});
