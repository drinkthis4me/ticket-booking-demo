import {
  eventDetailSchema,
  eventSummarySchema,
  type EventLifecycleDto,
  type TicketAvailabilityDto,
} from "@ticket-booking/types";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EventSeatStatus, EventStatus } from "@/generated/prisma/enums";
import type { EventDetailSource } from "./event-detail.source";
import type { EventSummarySource } from "./event-summary.source";
import { deriveEventLifecycle, toEventDetail, toEventSummary } from "./event.mapper";

const NOW = new Date("2026-06-15T12:00:00.000Z");
const at = (hoursFromNow: number) => new Date(NOW.getTime() + hoursFromNow * 60 * 60 * 1000);

const VENUE_ID = "22222222-2222-4222-8222-222222222222";
const SECTION_MAIN = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const SECTION_BALCONY = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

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

type DetailSeat = EventDetailSource["eventSeats"][number];
type SectionRef = { id: string; name: string };

const MAIN_FLOOR: SectionRef = { id: SECTION_MAIN, name: "Main Floor" };
const BALCONY: SectionRef = { id: SECTION_BALCONY, name: "Balcony" };

type SeatOptions = {
  id?: string;
  seatId?: string;
  priceMinor?: number;
  status?: DetailSeat["status"];
  section?: SectionRef;
  holdExpiresAt?: Date | null;
  holdId?: string;
};

function makeSeat(options: SeatOptions = {}): DetailSeat {
  const {
    id = "seat-1",
    seatId = `${id}-physical`,
    priceMinor = 120000,
    status = EventSeatStatus.AVAILABLE,
    section = MAIN_FLOOR,
    holdExpiresAt = null,
    holdId = `${id}-hold`,
  } = options;

  return {
    id,
    priceMinor,
    status,
    seat: { id: seatId, section },
    holdSeats: holdExpiresAt ? [{ id: holdId, hold: { expiresAt: holdExpiresAt } }] : [],
  };
}

type SeatCounts = {
  available?: number;
  sold?: number;
  held?: number;
  priceMinor?: number;
};

function makeSeatsInSection(section: SectionRef, counts: SeatCounts = {}): DetailSeat[] {
  const { available = 0, sold = 0, held = 0, priceMinor = 100000 } = counts;
  const seats: DetailSeat[] = [];

  const add = (status: DetailSeat["status"], holdExpiresAt: Date | null) => {
    const index = seats.length + 1;
    seats.push(
      makeSeat({
        id: `${section.id}-${index}`,
        seatId: `${section.id}-physical-${index}`,
        priceMinor,
        status,
        section,
        holdExpiresAt,
        holdId: `${section.id}-hold-${index}`,
      }),
    );
  };

  for (let index = 0; index < available; index += 1) add(EventSeatStatus.AVAILABLE, null);
  for (let index = 0; index < held; index += 1) add(EventSeatStatus.AVAILABLE, at(1));
  for (let index = 0; index < sold; index += 1) add(EventSeatStatus.SOLD, null);

  return seats;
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
    eventSeats: [
      makeSeat({ id: "main-1", priceMinor: 120000 }),
      makeSeat({ id: "main-2", priceMinor: 250000, status: EventSeatStatus.SOLD }),
    ],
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

  it("reports a postponed event as postponed and unavailable even while sales are open", () => {
    const summary = toEventSummary(
      makeEvent({
        status: EventStatus.POSTPONED,
        salesStartsAt: at(-1),
        salesEndsAt: at(2),
        eventSeats: [{ priceMinor: 120000 }],
        _count: { eventSeats: 12 },
      }),
      NOW,
    );

    expect(summary.eventLifecycle).toBe("postponed");
    expect(summary.ticketing.availability).toBe("not_available");
    expect(eventSummarySchema.safeParse(summary).success).toBe(true);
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
        availability: "available",
        onSaleAt: at(-1).toISOString(),
        salesEndAt: at(2).toISOString(),
        startingPriceMinor: 120000,
        currencyCode: "TWD",
        minTicketsPerOrder: 1,
        maxTicketsPerOrder: 8,
        waitlistEnabled: false,
        reminderEnabled: false,
      },
      sections: [
        {
          id: SECTION_MAIN,
          name: "Main Floor",
          priceMinor: 120000,
          capacity: 2,
          availability: "available",
          remainingCount: 1,
        },
      ],
    });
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
    expect(detail.ticketing.availability).toBe("sold_out");
    expect(detail.venue.region).toBeUndefined();
    expect(detail.venue.postalCode).toBeUndefined();
    expect(detail.venue.mapUrl).toBeUndefined();
    expect(detail.venue.transitNote).toBeUndefined();
    expect(detail.venue.accessibilityContact).toBeUndefined();
    expect(detail.venue.capacity).toBeUndefined();
    expect(detail.sections).toEqual([]);
    expect(eventDetailSchema.safeParse(detail).success).toBe(true);
  });

  const availabilityCases: Array<{
    label: string;
    overrides: Partial<EventDetailSource>;
    expected: TicketAvailabilityDto;
  }> = [
    {
      label: "cancelled events",
      overrides: { status: EventStatus.CANCELLED },
      expected: "not_available",
    },
    {
      label: "postponed events",
      overrides: { status: EventStatus.POSTPONED },
      expected: "not_available",
    },
    { label: "ended events", overrides: { endsAt: NOW }, expected: "not_available" },
    { label: "closed sales", overrides: { salesEndsAt: NOW }, expected: "not_available" },
    { label: "future sales", overrides: { salesStartsAt: at(1) }, expected: "not_available" },
    {
      label: "events without seats",
      overrides: { eventSeats: [], _count: { eventSeats: 0 } },
      expected: "sold_out",
    },
    {
      label: "fully sold events",
      overrides: { eventSeats: makeSeatsInSection(MAIN_FLOOR, { sold: 2 }) },
      expected: "sold_out",
    },
    {
      label: "fully held events",
      overrides: { eventSeats: makeSeatsInSection(MAIN_FLOOR, { held: 2 }) },
      expected: "temporarily_unavailable",
    },
    {
      label: "low inventory",
      overrides: { eventSeats: makeSeatsInSection(MAIN_FLOOR, { sold: 9, available: 1 }) },
      expected: "low",
    },
    {
      label: "inventory just above the low threshold",
      overrides: { eventSeats: makeSeatsInSection(MAIN_FLOOR, { sold: 8, available: 2 }) },
      expected: "available",
    },
    { label: "open sales", overrides: { salesStartsAt: NOW }, expected: "available" },
  ];

  for (const { label, overrides, expected } of availabilityCases) {
    it(`derives ticket availability for ${label}`, () => {
      const detail = toEventDetail(makeDetailEvent(overrides), NOW);

      expect(detail.ticketing.availability).toBe(expected);
      expect(eventDetailSchema.safeParse(detail).success).toBe(true);
    });
  }

  it("groups seats by section with capacity, sold, held and remaining counts", () => {
    const event = makeDetailEvent({
      eventSeats: [
        makeSeat({ id: "main-1", priceMinor: 120000, section: MAIN_FLOOR }),
        makeSeat({
          id: "main-2",
          priceMinor: 150000,
          status: EventSeatStatus.SOLD,
          section: MAIN_FLOOR,
        }),
        makeSeat({
          id: "main-3",
          priceMinor: 180000,
          section: MAIN_FLOOR,
          holdExpiresAt: at(1),
        }),
        makeSeat({ id: "balcony-1", priceMinor: 90000, section: BALCONY }),
        makeSeat({
          id: "balcony-2",
          priceMinor: 80000,
          section: BALCONY,
          holdExpiresAt: at(-1),
        }),
      ],
    });

    const detail = toEventDetail(event, NOW);

    expect(detail.sections).toEqual([
      {
        id: SECTION_BALCONY,
        name: "Balcony",
        priceMinor: 80000,
        capacity: 2,
        availability: "available",
        remainingCount: 2,
      },
      {
        id: SECTION_MAIN,
        name: "Main Floor",
        priceMinor: 120000,
        capacity: 3,
        availability: "available",
        remainingCount: 1,
      },
    ]);
    expect(detail.ticketing.startingPriceMinor).toBe(80000);
    expect(detail.ticketing.availability).toBe("available");
    expect(eventDetailSchema.safeParse(detail).success).toBe(true);
  });

  it("treats a hold expiring exactly now as no longer held", () => {
    const detail = toEventDetail(
      makeDetailEvent({
        eventSeats: [makeSeat({ id: "seat-1", priceMinor: 50000, holdExpiresAt: NOW })],
      }),
      NOW,
    );

    expect(detail.sections[0]).toMatchObject({
      capacity: 1,
      availability: "available",
      remainingCount: 1,
      priceMinor: 50000,
    });
    expect(detail.ticketing.availability).toBe("available");
  });

  it("marks fully sold inventory as sold_out and enables the waitlist", () => {
    const detail = toEventDetail(
      makeDetailEvent({ eventSeats: makeSeatsInSection(MAIN_FLOOR, { sold: 2 }) }),
      NOW,
    );

    expect(detail.ticketing.availability).toBe("sold_out");
    expect(detail.ticketing.waitlistEnabled).toBe(true);
    expect(detail.sections[0]).toEqual({
      id: SECTION_MAIN,
      name: "Main Floor",
      priceMinor: undefined,
      capacity: 2,
      availability: "sold_out",
      remainingCount: 0,
    });
  });

  it("marks fully held inventory as temporarily_unavailable without enabling the waitlist", () => {
    const detail = toEventDetail(
      makeDetailEvent({ eventSeats: makeSeatsInSection(MAIN_FLOOR, { held: 2 }) }),
      NOW,
    );

    expect(detail.ticketing.availability).toBe("temporarily_unavailable");
    expect(detail.ticketing.waitlistEnabled).toBe(false);
    expect(detail.sections[0]).toEqual({
      id: SECTION_MAIN,
      name: "Main Floor",
      priceMinor: undefined,
      capacity: 2,
      availability: "temporarily_unavailable",
      remainingCount: 0,
    });
  });

  it("flags low availability at exactly ten percent of capacity and available above it", () => {
    const atThreshold = toEventDetail(
      makeDetailEvent({
        eventSeats: makeSeatsInSection(MAIN_FLOOR, { sold: 9, available: 1 }),
      }),
      NOW,
    );
    const aboveThreshold = toEventDetail(
      makeDetailEvent({
        eventSeats: makeSeatsInSection(MAIN_FLOOR, { sold: 8, available: 2 }),
      }),
      NOW,
    );
    const exactlyTenPercentOfTwenty = toEventDetail(
      makeDetailEvent({
        eventSeats: makeSeatsInSection(MAIN_FLOOR, { sold: 18, available: 2 }),
      }),
      NOW,
    );

    expect(atThreshold.sections[0]).toMatchObject({
      capacity: 10,
      availability: "low",
      remainingCount: 1,
    });
    expect(aboveThreshold.sections[0]).toMatchObject({
      capacity: 10,
      availability: "available",
      remainingCount: 2,
    });
    expect(exactlyTenPercentOfTwenty.sections[0]).toMatchObject({
      capacity: 20,
      availability: "low",
      remainingCount: 2,
    });
    expect(exactlyTenPercentOfTwenty.ticketing.availability).toBe("low");
  });

  it("publishes the exact remaining count up to twelve and hides it above", () => {
    const twelveLeft = toEventDetail(
      makeDetailEvent({ eventSeats: makeSeatsInSection(MAIN_FLOOR, { available: 12 }) }),
      NOW,
    );
    const thirteenLeft = toEventDetail(
      makeDetailEvent({ eventSeats: makeSeatsInSection(MAIN_FLOOR, { available: 13 }) }),
      NOW,
    );

    expect(twelveLeft.sections[0]?.remainingCount).toBe(12);
    expect(thirteenLeft.sections[0]?.remainingCount).toBeUndefined();
  });

  it("omits section and starting prices when no available unheld seats remain", () => {
    const detail = toEventDetail(
      makeDetailEvent({
        eventSeats: [
          makeSeat({ id: "sold-1", priceMinor: 100000, status: EventSeatStatus.SOLD }),
          makeSeat({ id: "held-1", priceMinor: 200000, holdExpiresAt: at(1) }),
        ],
      }),
      NOW,
    );

    expect(detail.sections[0]?.priceMinor).toBeUndefined();
    expect(detail.ticketing.startingPriceMinor).toBeUndefined();
    expect(detail.ticketing.availability).toBe("temporarily_unavailable");
  });

  it("enables reminders only for upcoming events with future ticket sales", () => {
    const futureSales = toEventDetail(makeDetailEvent({ salesStartsAt: at(1) }), NOW);
    const openSales = toEventDetail(makeDetailEvent({ salesStartsAt: at(-1) }), NOW);
    const ongoing = toEventDetail(
      makeDetailEvent({
        startsAt: at(-1),
        endsAt: at(1),
        salesStartsAt: at(0.5),
      }),
      NOW,
    );
    const cancelled = toEventDetail(
      makeDetailEvent({ status: EventStatus.CANCELLED, salesStartsAt: at(1) }),
      NOW,
    );

    expect(futureSales.eventLifecycle).toBe("upcoming");
    expect(futureSales.ticketing.reminderEnabled).toBe(true);
    expect(openSales.ticketing.reminderEnabled).toBe(false);
    expect(ongoing.eventLifecycle).toBe("ongoing");
    expect(ongoing.ticketing.reminderEnabled).toBe(false);
    expect(cancelled.eventLifecycle).toBe("cancelled");
    expect(cancelled.ticketing.reminderEnabled).toBe(false);
  });

  it("reports postponed events with unavailable ticketing and no sales prompts", () => {
    const detail = toEventDetail(
      makeDetailEvent({ status: EventStatus.POSTPONED, salesStartsAt: at(1) }),
      NOW,
    );

    expect(detail.eventLifecycle).toBe("postponed");
    expect(detail.ticketing.availability).toBe("not_available");
    expect(detail.ticketing.waitlistEnabled).toBe(false);
    expect(detail.ticketing.reminderEnabled).toBe(false);
    expect(eventDetailSchema.safeParse(detail).success).toBe(true);
  });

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

  it("lets cancelled and postponed statuses win over a past end date", () => {
    expect(
      deriveEventLifecycle(makeDetailEvent({ status: EventStatus.CANCELLED, endsAt: at(-1) }), NOW),
    ).toBe("cancelled");
    expect(
      deriveEventLifecycle(makeDetailEvent({ status: EventStatus.POSTPONED, endsAt: at(-1) }), NOW),
    ).toBe("postponed");
  });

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
