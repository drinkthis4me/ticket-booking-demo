import { describe, expect, it } from "vitest";
import type { EventInventoryDto, SectionInventoryDto } from "@ticket-booking/types";

import { makeEventDetail, makeEventSection } from "@/test/fixtures/event-detail";

import type { EventInventoryResult } from "./load-event-inventory";
import { resolveTicketAction } from "./ticket-action";

const NOW = new Date("2027-03-01T12:00:00-05:00");

function makeInventory(sections: SectionInventoryDto[]): EventInventoryDto {
  return {
    eventId: "3f3a9a1e-6c2d-4f8b-9a12-7d5e0b2c4f60",
    currencyCode: "USD",
    sections,
    asOf: "2027-03-01T12:00:00Z",
  };
}

function ready(sections: SectionInventoryDto[]): EventInventoryResult {
  return { status: "ready", data: makeInventory(sections) };
}

describe("resolveTicketAction", () => {
  it.each(["cancelled", "postponed", "ended"] as const)(
    "returns no purchase action for a %s event",
    (eventLifecycle) => {
      const event = makeEventDetail({ eventLifecycle });

      expect(resolveTicketAction(event, { now: NOW })).toEqual({
        kind: "none",
        label: null,
        disabled: false,
      });
    },
  );

  it("returns find seats for an active event in an open ticketing window", () => {
    const event = makeEventDetail({ eventLifecycle: "upcoming" });

    expect(resolveTicketAction(event, { now: NOW })).toEqual({
      kind: "find_seats",
      label: "Find seats",
      disabled: false,
    });
  });

  it("returns not_on_sale when now is before onSaleAt", () => {
    const event = makeEventDetail({
      ticketing: { onSaleAt: "2027-03-01T12:00:01-05:00" },
    });

    expect(resolveTicketAction(event, { now: NOW })).toEqual({
      kind: "not_on_sale",
      label: "Not on sale yet",
      disabled: true,
    });
  });

  it("treats onSaleAt boundary as on sale (inclusive)", () => {
    const event = makeEventDetail({
      ticketing: { onSaleAt: "2027-03-01T12:00:00-05:00" },
    });

    expect(resolveTicketAction(event, { now: NOW })).toEqual({
      kind: "find_seats",
      label: "Find seats",
      disabled: false,
    });
  });

  it("returns sales_closed when now is after salesEndAt", () => {
    const event = makeEventDetail({
      ticketing: { salesEndAt: "2027-03-01T11:59:59-05:00" },
    });

    expect(resolveTicketAction(event, { now: NOW })).toEqual({
      kind: "sales_closed",
      label: "Sales closed",
      disabled: true,
    });
  });

  it("treats salesEndAt boundary as open (inclusive)", () => {
    const event = makeEventDetail({
      ticketing: { salesEndAt: "2027-03-01T12:00:00-05:00" },
    });

    expect(resolveTicketAction(event, { now: NOW })).toEqual({
      kind: "find_seats",
      label: "Find seats",
      disabled: false,
    });
  });

  it("treats missing ticketing bounds as open", () => {
    const event = makeEventDetail({
      ticketing: { onSaleAt: undefined, salesEndAt: undefined },
    });

    expect(resolveTicketAction(event, { now: NOW })).toEqual({
      kind: "find_seats",
      label: "Find seats",
      disabled: false,
    });
  });

  it("returns sold_out when every section is sold out", () => {
    const event = makeEventDetail();

    expect(
      resolveTicketAction(event, {
        now: NOW,
        inventoryResult: ready([
          makeEventSection(0, { availability: "sold_out" }),
          makeEventSection(1, { availability: "sold_out" }),
        ]),
      }),
    ).toEqual({
      kind: "sold_out",
      label: "Sold out",
      disabled: true,
    });
  });

  it("returns not_available when sections are non-purchasable but not all sold out (stricter rule)", () => {
    const event = makeEventDetail();

    expect(
      resolveTicketAction(event, {
        now: NOW,
        inventoryResult: ready([
          makeEventSection(0, { availability: "sold_out" }),
          makeEventSection(1, { availability: "not_available" }),
        ]),
      }),
    ).toEqual({
      kind: "not_available",
      label: "Not available",
      disabled: true,
    });
  });

  it("returns not_available when all sections are temporarily unavailable", () => {
    const event = makeEventDetail();

    expect(
      resolveTicketAction(event, {
        now: NOW,
        inventoryResult: ready([
          makeEventSection(0, { availability: "temporarily_unavailable" }),
          makeEventSection(1, { availability: "temporarily_unavailable" }),
        ]),
      }),
    ).toEqual({
      kind: "not_available",
      label: "Not available",
      disabled: true,
    });
  });

  it("treats empty sections as not available", () => {
    const event = makeEventDetail();

    expect(
      resolveTicketAction(event, {
        now: NOW,
        inventoryResult: ready([]),
      }),
    ).toEqual({
      kind: "not_available",
      label: "Not available",
      disabled: true,
    });
  });

  it("returns find_seats when any section is purchasable (available)", () => {
    const event = makeEventDetail();

    expect(
      resolveTicketAction(event, {
        now: NOW,
        inventoryResult: ready([
          makeEventSection(0, { availability: "sold_out" }),
          makeEventSection(1, { availability: "available" }),
        ]),
      }),
    ).toEqual({
      kind: "find_seats",
      label: "Find seats",
      disabled: false,
    });
  });

  it("returns find_seats when any section is low availability", () => {
    const event = makeEventDetail();

    expect(
      resolveTicketAction(event, {
        now: NOW,
        inventoryResult: ready([
          makeEventSection(0, { availability: "sold_out" }),
          makeEventSection(1, { availability: "low", remainingCount: 3 }),
        ]),
      }),
    ).toEqual({
      kind: "find_seats",
      label: "Find seats",
      disabled: false,
    });
  });

  it("does not block when inventory result is missing", () => {
    const event = makeEventDetail();

    expect(resolveTicketAction(event, { now: NOW })).toEqual({
      kind: "find_seats",
      label: "Find seats",
      disabled: false,
    });
  });

  it.each([{ status: "error", message: "boom" } as const, { status: "not_found" } as const])(
    "does not block when inventory is $status (non-blocking fallback)",
    (inventoryResult) => {
      const event = makeEventDetail();

      expect(resolveTicketAction(event, { now: NOW, inventoryResult })).toEqual({
        kind: "find_seats",
        label: "Find seats",
        disabled: false,
      });
    },
  );

  it("applies precedence: lifecycle blocks before window and inventory", () => {
    const event = makeEventDetail({
      eventLifecycle: "cancelled",
      ticketing: { onSaleAt: "2027-04-01T10:00:00-05:00" },
    });

    expect(
      resolveTicketAction(event, {
        now: NOW,
        inventoryResult: ready([makeEventSection(0, { availability: "available" })]),
      }),
    ).toEqual({
      kind: "none",
      label: null,
      disabled: false,
    });
  });

  it("applies precedence: ticketing window blocks before inventory", () => {
    const event = makeEventDetail({
      ticketing: { onSaleAt: "2027-04-01T10:00:00-05:00" },
    });

    expect(
      resolveTicketAction(event, {
        now: NOW,
        inventoryResult: ready([makeEventSection(0, { availability: "available" })]),
      }),
    ).toEqual({
      kind: "not_on_sale",
      label: "Not on sale yet",
      disabled: true,
    });
  });
});
