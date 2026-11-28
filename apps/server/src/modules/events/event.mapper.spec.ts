import {
  eventDetailSchema,
  eventSummarySchema,
  type EventLifecycleDto,
  type TicketAvailabilityDto,
} from "@ticket-booking/types";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EventStatus } from "@/generated/prisma/enums";
import type { EventDetailSource } from "./event-detail.source";
import type { EventSummarySource } from "./event-summary.source";
import {
  deriveEventLifecycle,
  deriveTicketAvailability,
  toEventDetail,
  toEventSummary,
} from "./event.mapper";

const NOW = new Date("2026-06-15T12:00:00.000Z");
const at = (hoursFromNow: number) => new Date(NOW.getTime() + hoursFromNow * 60 * 60 * 1000);

function makeEvent(overrides: Partial<EventSummarySource> = {}): EventSummarySource {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    slug: "jazz-night",
    name: "Jazz Night",
    status: EventStatus.PUBLISHED,
    currencyCode: "TWD",
    coverImageUrl: "https://cdn.example/jazz.jpg",
    coverImageAlt: "Jazz Night poster",
    timeZone: "Asia/Taipei",
    startsAt: new Date("2026-07-01T10:00:00.000Z"),
    publishedAt: new Date("2026-06-10T09:00:00.000Z"),
    endsAt: at(3),
    salesStartsAt: at(-1),
    salesEndsAt: at(2),
    category: { slug: "concerts", name: "Concerts" },
    venue: { name: "Taipei Hall", city: "Taipei" },
    eventSeats: [{ priceMinor: 120000 }, { priceMinor: 250000 }],
    _count: { eventSeats: 12 },
    ...overrides,
  };
}

const VENUE_ID = "22222222-2222-4222-8222-222222222222";

function makeDetailEvent(overrides: Partial<EventDetailSource> = {}): EventDetailSource {
  const base = makeEvent();
  return {
    ...base,
    subtitle: "A night of jazz",
    description: "Live jazz in the city.",
    category: { ...base.category, _count: { events: 6 } },
    venue: { id: VENUE_ID, name: base.venue.name, address: "1 Taipei Ave", city: base.venue.city },
    ...overrides,
  };
}

describe("toEventSummary", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("maps every source field into the public summary contract", () => {
    const summary = toEventSummary(makeEvent(), NOW);

    expect(summary).toEqual({
      id: "11111111-1111-4111-8111-111111111111",
      slug: "jazz-night",
      title: "Jazz Night",
      category: "concerts",
      startsAt: "2026-07-01T10:00:00.000Z",
      publishedAt: "2026-06-10T09:00:00.000Z",
      timeZone: "Asia/Taipei",
      eventLifecycle: "upcoming",
      ticketing: {
        availability: "available",
        isDiscounted: false,
        onSaleAt: "2026-06-15T11:00:00.000Z",
        startingPriceMinor: 120000,
        currencyCode: "TWD",
      },
      venue: { name: "Taipei Hall", city: "Taipei" },
      image: { src: "https://cdn.example/jazz.jpg", alt: "Jazz Night poster" },
    });
    expect(eventSummarySchema.safeParse(summary).success).toBe(true);
  });

  it("maps a missing publishedAt to undefined", () => {
    const summary = toEventSummary(makeEvent({ publishedAt: null }), NOW);

    expect(summary.publishedAt).toBeUndefined();
    expect(eventSummarySchema.safeParse(summary).success).toBe(true);
  });

  it("reports a cancelled event as cancelled with unavailable ticketing", () => {
    const summary = toEventSummary(
      makeEvent({
        status: EventStatus.CANCELLED,
        endsAt: at(-2),
        salesEndsAt: at(-1),
        salesStartsAt: at(1),
        _count: { eventSeats: 0 },
        eventSeats: [],
      }),
      NOW,
    );

    expect(summary.eventLifecycle).toBe("cancelled");
    expect(summary.ticketing.availability).toBe("not_available");
  });

  it("reports ended when the event has finished, including at the exact boundary", () => {
    const summary = toEventSummary(
      makeEvent({
        endsAt: NOW,
        salesEndsAt: at(-1),
        salesStartsAt: at(1),
        _count: { eventSeats: 0 },
        eventSeats: [],
      }),
      NOW,
    );

    expect(summary.eventLifecycle).toBe("ended");
    expect(summary.ticketing.availability).toBe("not_available");
  });

  it("reports ticketing as not_available when ticket sales have ended", () => {
    const summary = toEventSummary(makeEvent({ salesEndsAt: NOW }), NOW);

    expect(summary.eventLifecycle).toBe("upcoming");
    expect(summary.ticketing.availability).toBe("not_available");
  });

  it("reports ticketing as not_available while the sales start is in the future", () => {
    const summary = toEventSummary(
      makeEvent({ salesStartsAt: at(1), salesEndsAt: at(2), endsAt: at(3) }),
      NOW,
    );

    expect(summary.eventLifecycle).toBe("upcoming");
    expect(summary.ticketing.availability).toBe("not_available");
  });

  it("reports sold_out when no available seats remain", () => {
    const summary = toEventSummary(makeEvent({ eventSeats: [], _count: { eventSeats: 0 } }), NOW);

    expect(summary.ticketing.availability).toBe("sold_out");
    expect(summary.ticketing.startingPriceMinor).toBeUndefined();
  });

  it("reports low availability when seats are at or below the threshold", () => {
    const summary = toEventSummary(makeEvent({ _count: { eventSeats: 10 } }), NOW);

    expect(summary.ticketing.availability).toBe("low");
  });

  it("reports available when the sales start is exactly now", () => {
    expect(toEventSummary(makeEvent({ salesStartsAt: NOW }), NOW).ticketing.availability).toBe(
      "available",
    );
  });

  it("derives status and availability from the injected now value", () => {
    const event = makeEvent({ salesStartsAt: at(1), salesEndsAt: at(2), endsAt: at(3) });

    expect(toEventSummary(event, NOW).ticketing.availability).toBe("not_available");
    expect(toEventSummary(event, at(1.5)).ticketing.availability).toBe("available");
    expect(toEventSummary(event, at(2)).ticketing.availability).toBe("not_available");
    expect(toEventSummary(event, at(4)).eventLifecycle).toBe("ended");
  });

  it("uses the current time when no now is supplied", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);

    const event = makeEvent({ salesStartsAt: at(1), salesEndsAt: at(2), endsAt: at(3) });

    expect(toEventSummary(event).ticketing.availability).toBe("not_available");
  });

  it("maps a missing cover image to an empty src and the event name as alt", () => {
    const summary = toEventSummary(makeEvent({ coverImageUrl: null, coverImageAlt: null }), NOW);

    expect(summary.image).toEqual({ src: "", alt: "Jazz Night" });
  });

  it("keeps an explicit cover alt when the cover URL is missing", () => {
    const summary = toEventSummary(
      makeEvent({ coverImageUrl: null, coverImageAlt: "Poster by an artist" }),
      NOW,
    );

    expect(summary.image).toEqual({ src: "", alt: "Poster by an artist" });
  });

  it("leaves price and onSaleAt undefined when the source has no seats or sales start", () => {
    const summary = toEventSummary(
      makeEvent({ eventSeats: [], _count: { eventSeats: 12 }, salesStartsAt: null }),
      NOW,
    );

    expect(summary.ticketing.startingPriceMinor).toBeUndefined();
    expect(summary.ticketing.onSaleAt).toBeUndefined();
    expect(summary.ticketing.availability).toBe("available");
  });
});

describe("toEventDetail", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("maps every source field into the public detail contract", () => {
    const event = makeDetailEvent();
    const detail = toEventDetail(event, NOW);

    expect(detail).toEqual({
      id: "11111111-1111-4111-8111-111111111111",
      slug: "jazz-night",
      title: "Jazz Night",
      subtitle: "A night of jazz",
      description: "Live jazz in the city.",
      category: { slug: "concerts", name: "Concerts", eventCount: 6 },
      startsAt: "2026-07-01T10:00:00.000Z",
      endsAt: at(3).toISOString(),
      timeZone: "Asia/Taipei",
      venue: {
        id: VENUE_ID,
        name: "Taipei Hall",
        address: "1 Taipei Ave",
        city: "Taipei",
      },
      images: { cover: { src: "https://cdn.example/jazz.jpg", alt: "Jazz Night poster" } },
      ticketing: {
        availability: "available",
        onSaleAt: at(-1).toISOString(),
        salesEndAt: at(2).toISOString(),
        startingPriceMinor: 120000,
        currencyCode: "TWD",
        minTicketsPerOrder: 1,
        maxTicketsPerOrder: 8,
      },
    });
    expect(eventDetailSchema.safeParse(detail).success).toBe(true);
  });

  it("falls back to an empty cover src and the event name as alt", () => {
    const detail = toEventDetail(
      makeDetailEvent({ coverImageUrl: null, coverImageAlt: null }),
      NOW,
    );

    expect(detail.images).toEqual({ cover: { src: "", alt: "Jazz Night" } });
  });

  it("keeps an explicit cover alt when the cover URL is missing", () => {
    const detail = toEventDetail(
      makeDetailEvent({ coverImageUrl: null, coverImageAlt: "Poster by an artist" }),
      NOW,
    );

    expect(detail.images).toEqual({ cover: { src: "", alt: "Poster by an artist" } });
  });

  it("maps nullable detail fields to undefined and omits a missing starting price", () => {
    const detail = toEventDetail(
      makeDetailEvent({
        subtitle: null,
        endsAt: null,
        salesStartsAt: null,
        salesEndsAt: null,
        eventSeats: [],
        _count: { eventSeats: 12 },
      }),
      NOW,
    );

    expect(detail.subtitle).toBeUndefined();
    expect(detail.endsAt).toBeUndefined();
    expect(detail.ticketing.onSaleAt).toBeUndefined();
    expect(detail.ticketing.salesEndAt).toBeUndefined();
    expect(detail.ticketing.startingPriceMinor).toBeUndefined();
    expect(eventDetailSchema.safeParse(detail).success).toBe(true);
  });

  const availabilityCases: Array<{
    label: string;
    overrides: Partial<EventDetailSource>;
    expected: TicketAvailabilityDto;
  }> = [
    {
      label: "cancelled events",
      overrides: { status: EventStatus.CANCELLED, endsAt: at(-2), _count: { eventSeats: 0 } },
      expected: "not_available",
    },
    { label: "ended events", overrides: { endsAt: NOW }, expected: "not_available" },
    { label: "closed sales", overrides: { salesEndsAt: NOW }, expected: "not_available" },
    { label: "future sales", overrides: { salesStartsAt: at(1) }, expected: "not_available" },
    {
      label: "events without available seats",
      overrides: { eventSeats: [], _count: { eventSeats: 0 } },
      expected: "sold_out",
    },
    {
      label: "low inventory",
      overrides: { _count: { eventSeats: 10 } },
      expected: "low",
    },
    { label: "open sales", overrides: { salesStartsAt: NOW }, expected: "available" },
  ];

  for (const { label, overrides, expected } of availabilityCases) {
    it(`derives ticket availability for ${label}`, () => {
      const event = makeDetailEvent(overrides);
      const detail = toEventDetail(event, NOW);

      expect(detail.ticketing.availability).toBe(expected);
      expect(detail.ticketing.availability).toBe(deriveTicketAvailability(event, NOW));
    });
  }

  const lifecycleCases: Array<{
    label: string;
    overrides: Partial<EventDetailSource>;
    expected: EventLifecycleDto;
  }> = [
    {
      label: "cancelled events",
      overrides: { status: EventStatus.CANCELLED },
      expected: "cancelled",
    },
    { label: "events ending at now", overrides: { endsAt: NOW }, expected: "ended" },
    { label: "events starting at now", overrides: { startsAt: NOW }, expected: "ongoing" },
    {
      label: "events already in progress",
      overrides: { startsAt: at(-1), endsAt: at(1) },
      expected: "ongoing",
    },
    {
      label: "future published events",
      overrides: { status: EventStatus.PUBLISHED },
      expected: "upcoming",
    },
    {
      label: "future draft events",
      overrides: { status: EventStatus.DRAFT },
      expected: "upcoming",
    },
  ];

  for (const { label, overrides, expected } of lifecycleCases) {
    it(`derives event lifecycle for ${label}`, () => {
      expect(deriveEventLifecycle(makeDetailEvent(overrides), NOW)).toBe(expected);
    });
  }

  it("derives the availability from the injected now value", () => {
    const event = makeDetailEvent({ salesStartsAt: at(1), salesEndsAt: at(2), endsAt: at(3) });

    expect(toEventDetail(event, NOW).ticketing.availability).toBe("not_available");
    expect(toEventDetail(event, at(1.5)).ticketing.availability).toBe("available");
    expect(toEventDetail(event, at(2)).ticketing.availability).toBe("not_available");
  });

  it("uses the current time when no now is supplied", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);

    const event = makeDetailEvent({ salesStartsAt: at(1), salesEndsAt: at(2), endsAt: at(3) });

    expect(toEventDetail(event).ticketing.availability).toBe("not_available");
  });
});
