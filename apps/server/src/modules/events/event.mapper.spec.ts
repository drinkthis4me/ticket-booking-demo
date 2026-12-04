import { eventDetailSchema, type EventLifecycleDto } from "@ticket-booking/types";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EventStatus } from "@/generated/prisma/enums";
import type { EventDetailSource } from "./event-detail.source";
import type { EventSummarySource } from "./event-summary.source";
import { deriveEventLifecycle, toEventDetail, toEventSummary } from "./event.mapper";

const NOW = new Date("2026-06-15T12:00:00.000Z");
const at = (hoursFromNow: number) => new Date(NOW.getTime() + hoursFromNow * 60 * 60 * 1000);

const VENUE_ID = "22222222-2222-4222-8222-222222222222";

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
    eventSeats: [{ priceTier: { priceMinor: 120000 } }],
    _count: { eventSeats: 12 },
    ...overrides,
  };
}

function makeVenue(
  overrides: Partial<EventDetailSource["venue"]> = {},
): EventDetailSource["venue"] {
  return {
    id: VENUE_ID,
    slug: "taipei-hall",
    name: "Taipei Hall",
    address: "1 Taipei Ave",
    city: "Taipei",
    region: "Taipei",
    postalCode: "100",
    mapUrl: "https://maps.example/taipei-hall",
    transitNote: "MRT Taipei 101",
    accessibilityContact: "access@example.test",
    capacity: 1500,
    ...overrides,
  };
}

function makeDetailEvent(overrides: Partial<EventDetailSource> = {}): EventDetailSource {
  const base = makeEvent();
  return {
    ...base,
    subtitle: "A night of jazz",
    description: "Live jazz in the city.",
    doorsAt: new Date("2026-07-01T09:00:00.000Z"),
    minimumAge: 18,
    statusNotice: "Latecomers are admitted during pauses.",
    category: { ...base.category, _count: { events: 6 } },
    venue: makeVenue({ name: base.venue.name, city: base.venue.city }),
    eventSeats: [{ priceTier: { priceMinor: 120000 } }],
    ...overrides,
  };
}

describe("toEventSummary", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("maps source fields into the public summary contract", () => {
    const summary = toEventSummary(makeEvent(), NOW);

    expect(summary).toMatchObject({
      id: "11111111-1111-4111-8111-111111111111",
      slug: "jazz-night",
      title: "Jazz Night",
      eventLifecycle: "upcoming",
      startsAt: "2026-07-01T10:00:00.000Z",
      timeZone: "Asia/Taipei",
      venue: { name: "Taipei Hall", city: "Taipei" },
      ticketing: {
        isDiscounted: false,
        onSaleAt: at(-1).toISOString(),
        startingPriceMinor: 120000,
        currencyCode: "TWD",
      },
    });
    expect(summary.ticketing).not.toHaveProperty("availability");
    expect(summary).not.toHaveProperty("sections");
  });

  it("maps a missing cover image to an empty src and the event name as alt", () => {
    const summary = toEventSummary(makeEvent({ coverImageUrl: null, coverImageAlt: null }), NOW);

    expect(summary.image).toEqual({ src: "", alt: "Jazz Night" });
  });

  it("leaves onSaleAt and startingPriceMinor undefined when absent", () => {
    const summary = toEventSummary(
      makeEvent({ salesStartsAt: null, eventSeats: [], _count: { eventSeats: 0 } }),
      NOW,
    );

    expect(summary.ticketing.onSaleAt).toBeUndefined();
    expect(summary.ticketing.startingPriceMinor).toBeUndefined();
    expect(summary.ticketing).not.toHaveProperty("availability");
  });

  it("derives lifecycle from the injected now", () => {
    const event = makeEvent({ startsAt: at(1), endsAt: at(3) });

    expect(toEventSummary(event, NOW).eventLifecycle).toBe("upcoming");
    expect(toEventSummary(event, at(1.5)).eventLifecycle).toBe("ongoing");
    expect(toEventSummary(event, at(4)).eventLifecycle).toBe("ended");
  });

  it("uses the current time when no now is supplied", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);

    const event = makeEvent({ startsAt: at(1), endsAt: at(3) });
    expect(toEventSummary(event).eventLifecycle).toBe("upcoming");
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
      eventLifecycle: "upcoming",
      startsAt: "2026-07-01T10:00:00.000Z",
      endsAt: at(3).toISOString(),
      doorsAt: "2026-07-01T09:00:00.000Z",
      minimumAge: 18,
      statusNotice: "Latecomers are admitted during pauses.",
      timeZone: "Asia/Taipei",
      venue: {
        id: VENUE_ID,
        slug: "taipei-hall",
        name: "Taipei Hall",
        address: "1 Taipei Ave",
        city: "Taipei",
        region: "Taipei",
        postalCode: "100",
        mapUrl: "https://maps.example/taipei-hall",
        transitNote: "MRT Taipei 101",
        accessibilityContact: "access@example.test",
        capacity: 1500,
      },
      images: { cover: { src: "https://cdn.example/jazz.jpg", alt: "Jazz Night poster" } },
      ticketing: {
        onSaleAt: at(-1).toISOString(),
        salesEndAt: at(2).toISOString(),
        startingPriceMinor: 120000,
        currencyCode: "TWD",
        minTicketsPerOrder: 1,
        maxTicketsPerOrder: 8,
      },
    });
    expect(detail).not.toHaveProperty("sections");
    expect(detail.ticketing).not.toHaveProperty("availability");
    expect(eventDetailSchema.safeParse(detail).success).toBe(true);
  });

  it("maps nullable detail and venue fields to undefined", () => {
    const detail = toEventDetail(
      makeDetailEvent({
        subtitle: null,
        endsAt: null,
        doorsAt: null,
        minimumAge: null,
        statusNotice: null,
        salesStartsAt: null,
        salesEndsAt: null,
        venue: makeVenue({
          region: null,
          postalCode: null,
          mapUrl: null,
          transitNote: null,
          accessibilityContact: null,
          capacity: null,
        }),
        eventSeats: [],
        _count: { eventSeats: 12 },
      }),
      NOW,
    );

    expect(detail.subtitle).toBeUndefined();
    expect(detail.endsAt).toBeUndefined();
    expect(detail.doorsAt).toBeUndefined();
    expect(detail.minimumAge).toBeUndefined();
    expect(detail.statusNotice).toBeUndefined();
    expect(detail.ticketing.onSaleAt).toBeUndefined();
    expect(detail.ticketing.salesEndAt).toBeUndefined();
    expect(detail.ticketing.startingPriceMinor).toBeUndefined();
    expect(detail.venue.region).toBeUndefined();
    expect(detail.venue.postalCode).toBeUndefined();
    expect(detail.venue.mapUrl).toBeUndefined();
    expect(detail.venue.transitNote).toBeUndefined();
    expect(detail.venue.accessibilityContact).toBeUndefined();
    expect(detail.venue.capacity).toBeUndefined();
    expect(detail).not.toHaveProperty("sections");
    expect(detail.ticketing).not.toHaveProperty("availability");
    expect(eventDetailSchema.safeParse(detail).success).toBe(true);
  });

  it("derives lifecycle from the injected now", () => {
    const event = makeDetailEvent({ salesStartsAt: at(1), endsAt: at(3), startsAt: at(2) });

    expect(toEventDetail(event, NOW).eventLifecycle).toBe("upcoming");
    expect(toEventDetail(event, at(1.5)).eventLifecycle).toBe("upcoming");
    expect(toEventDetail(event, at(4)).eventLifecycle).toBe("ended");
  });

  it("uses the current time when no now is supplied", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);

    const event = makeDetailEvent({ salesStartsAt: at(1), endsAt: at(3), startsAt: at(2) });
    expect(toEventDetail(event).eventLifecycle).toBe("upcoming");
  });
});

describe("deriveEventLifecycle", () => {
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
    {
      label: "postponed events",
      overrides: { status: EventStatus.POSTPONED },
      expected: "postponed",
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
  ];

  for (const { label, overrides, expected } of lifecycleCases) {
    it(`derives ${expected} for ${label}`, () => {
      expect(deriveEventLifecycle(makeDetailEvent(overrides), NOW)).toBe(expected);
    });
  }

  it("lets cancelled and postponed statuses win over a past end date", () => {
    expect(
      deriveEventLifecycle(makeDetailEvent({ status: EventStatus.CANCELLED, endsAt: at(-1) }), NOW),
    ).toBe("cancelled");
    expect(
      deriveEventLifecycle(makeDetailEvent({ status: EventStatus.POSTPONED, endsAt: at(-1) }), NOW),
    ).toBe("postponed");
  });
});
