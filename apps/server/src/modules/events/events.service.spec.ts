import { NotFoundException } from "@nestjs/common";
import {
  DEFAULT_EVENT_LIST_SORT,
  eventDetailSchema,
  eventFiltersSchema,
  type EventListQueryDto,
} from "@ticket-booking/types";
import type { PrismaService } from "@/core/prisma/prisma.service";
import { EventPlacementType, EventSeatStatus, EventStatus } from "@/generated/prisma/enums";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eventDetailSelect, type EventDetailSource } from "./event-detail.source";
import { eventSummarySelect, type EventSummarySource } from "./event-summary.source";
import { EventsService } from "./events.service";

const NOW = new Date("2026-06-15T12:00:00.000Z");
const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const MISSING_EVENT_ID = "33333333-3333-4333-8333-333333333333";
const DRAFT_EVENT_ID = "44444444-4444-4444-8444-444444444444";
const at = (hoursFromNow: number) => new Date(NOW.getTime() + hoursFromNow * 60 * 60 * 1000);
const activeWindow = {
  OR: [{ startsAt: null }, { startsAt: { lte: NOW } }],
  AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: NOW } }] }],
};

function makeEvent(slug: string, overrides: Partial<EventSummarySource> = {}): EventSummarySource {
  return {
    id: EVENT_ID,
    slug,
    name: "Event",
    status: EventStatus.PUBLISHED,
    currencyCode: "TWD",
    coverImageUrl: null,
    coverImageAlt: null,
    timeZone: "Asia/Taipei",
    startsAt: new Date("2026-07-01T10:00:00.000Z"),
    publishedAt: new Date("2026-06-10T09:00:00.000Z"),
    endsAt: null,
    salesStartsAt: null,
    salesEndsAt: null,
    category: { slug: "concerts", name: "Concerts" },
    venue: { name: "Taipei Hall", city: "Taipei" },
    eventSeats: [{ priceMinor: 100000 }],
    _count: { eventSeats: 10 },
    ...overrides,
  };
}

const VENUE_ID = "22222222-2222-4222-8222-222222222222";
const SECTION_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

type DetailSeat = EventDetailSource["eventSeats"][number];

function makeDetailVenue(
  overrides: Partial<EventDetailSource["venue"]> = {},
): EventDetailSource["venue"] {
  return {
    id: VENUE_ID,
    slug: "taipei-hall",
    name: "Taipei Hall",
    address: "1 Taipei Ave",
    city: "Taipei",
    region: null,
    postalCode: null,
    mapUrl: null,
    transitNote: null,
    accessibilityContact: null,
    capacity: null,
    ...overrides,
  };
}

function makeDetailSeat(
  overrides: Partial<DetailSeat> & { holdExpiresAt?: Date | null } = {},
): DetailSeat {
  const {
    id = "seat-1",
    priceMinor = 100000,
    status = EventSeatStatus.AVAILABLE,
    seat = { id: "physical-seat-1", section: { id: SECTION_ID, name: "Main Floor" } },
    holdSeats = [],
    holdExpiresAt = null,
    ...rest
  } = overrides;

  return {
    id,
    priceMinor,
    status,
    seat,
    holdSeats: holdExpiresAt
      ? [{ id: `${id}-hold`, hold: { expiresAt: holdExpiresAt } }]
      : holdSeats,
    ...rest,
  };
}

function makeDetailEvent(
  slug: string,
  overrides: Partial<EventDetailSource> = {},
): EventDetailSource {
  const base = makeEvent(slug);
  return {
    ...base,
    subtitle: "A night of jazz",
    description: "Live jazz in the city.",
    doorsAt: at(-2),
    minimumAge: 18,
    statusNotice: null,
    category: { slug: base.category.slug, name: base.category.name, _count: { events: 5 } },
    venue: makeDetailVenue({ name: base.venue.name, city: base.venue.city }),
    eventSeats: [makeDetailSeat()],
    ...overrides,
  };
}

function makeQuery(overrides: Partial<EventListQueryDto> = {}): EventListQueryDto {
  return { sort: DEFAULT_EVENT_LIST_SORT, page: 1, pageSize: 20, ...overrides };
}

/** Explicit expected DTO, independent of the production mapper. */
function expectedSummary(event: EventSummarySource) {
  return {
    id: event.id,
    slug: event.slug,
    title: event.name,
    category: event.category.slug,
    startsAt: event.startsAt.toISOString(),
    publishedAt: event.publishedAt?.toISOString(),
    timeZone: event.timeZone,
    eventLifecycle: "upcoming" as const,
    ticketing: {
      availability: "low" as const,
      isDiscounted: false,
      onSaleAt: event.salesStartsAt?.toISOString(),
      startingPriceMinor: event.eventSeats[0]?.priceMinor,
      currencyCode: event.currencyCode,
    },
    venue: { name: event.venue.name, city: event.venue.city },
    image: { src: event.coverImageUrl ?? "", alt: event.coverImageAlt ?? event.name },
  };
}

type MockPrisma = {
  $queryRaw: ReturnType<typeof vi.fn>;
  eventPlacement: { findFirst: ReturnType<typeof vi.fn>; findMany: ReturnType<typeof vi.fn> };
  event: { findMany: ReturnType<typeof vi.fn>; findFirst: ReturnType<typeof vi.fn> };
  venue: { findMany: ReturnType<typeof vi.fn> };
  category: { findMany: ReturnType<typeof vi.fn> };
};

function createPrismaMock(): MockPrisma {
  return {
    $queryRaw: vi.fn(),
    eventPlacement: { findFirst: vi.fn(), findMany: vi.fn() },
    event: { findMany: vi.fn(), findFirst: vi.fn() },
    venue: { findMany: vi.fn() },
    category: { findMany: vi.fn() },
  };
}

describe("EventsService home-catalog queries", () => {
  let prisma: MockPrisma;
  let service: EventsService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new EventsService(prisma as unknown as PrismaService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("findFeatured", () => {
    it("queries the active, published HOME_FEATURED placement and returns its event", async () => {
      const event = makeEvent("featured");
      prisma.eventPlacement.findFirst.mockResolvedValue({ event });

      await expect(service.findFeatured(NOW)).resolves.toBe(event);
      expect(prisma.eventPlacement.findFirst).toHaveBeenCalledTimes(1);
      expect(prisma.eventPlacement.findFirst).toHaveBeenCalledWith({
        where: {
          type: EventPlacementType.HOME_FEATURED,
          OR: [{ startsAt: null }, { startsAt: { lte: NOW } }],
          AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: NOW } }] }],
          event: { status: EventStatus.PUBLISHED },
        },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        select: { event: { select: eventSummarySelect } },
      });
    });

    it("returns null when no featured placement is active", async () => {
      prisma.eventPlacement.findFirst.mockResolvedValue(null);

      await expect(service.findFeatured(NOW)).resolves.toBeNull();
      expect(prisma.eventPlacement.findFirst).toHaveBeenCalledTimes(1);
    });

    it("uses the current time for the window when no now is supplied", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(NOW);
      prisma.eventPlacement.findFirst.mockResolvedValue(null);

      await service.findFeatured();

      expect(prisma.eventPlacement.findFirst).toHaveBeenCalledWith({
        where: {
          type: EventPlacementType.HOME_FEATURED,
          OR: activeWindow.OR,
          AND: activeWindow.AND,
          event: { status: EventStatus.PUBLISHED },
        },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        select: { event: { select: eventSummarySelect } },
      });
    });
  });

  describe("findHomeEvents", () => {
    it("queries active HOME_EVENTS placements in sort order and unwraps the events", async () => {
      const first = makeEvent("first");
      const second = makeEvent("second");
      prisma.eventPlacement.findMany.mockResolvedValue([{ event: first }, { event: second }]);

      await expect(service.findHomeEvents(NOW)).resolves.toEqual([first, second]);
      expect(prisma.eventPlacement.findMany).toHaveBeenCalledTimes(1);
      expect(prisma.eventPlacement.findMany).toHaveBeenCalledWith({
        where: {
          type: EventPlacementType.HOME_EVENTS,
          OR: [{ startsAt: null }, { startsAt: { lte: NOW } }],
          AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: NOW } }] }],
          event: { status: EventStatus.PUBLISHED },
        },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        select: { event: { select: eventSummarySelect } },
      });
    });

    it("returns an empty list when there are no active home placements", async () => {
      prisma.eventPlacement.findMany.mockResolvedValue([]);

      await expect(service.findHomeEvents(NOW)).resolves.toEqual([]);
    });
  });

  describe("findRecentAnnouncements", () => {
    it("queries published dated events, newest first, limited to three", async () => {
      const events = [makeEvent("one"), makeEvent("two"), makeEvent("three")];
      prisma.event.findMany.mockResolvedValue(events);

      await expect(service.findRecentAnnouncements()).resolves.toBe(events);
      expect(prisma.event.findMany).toHaveBeenCalledTimes(1);
      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: { status: EventStatus.PUBLISHED, publishedAt: { not: null } },
        orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
        take: 3,
        select: eventSummarySelect,
      });
    });

    it("returns an empty list when there are no published announcements", async () => {
      prisma.event.findMany.mockResolvedValue([]);

      await expect(service.findRecentAnnouncements()).resolves.toEqual([]);
    });
  });

  describe("findCategoriesWithCounts", () => {
    it("orders categories by sortOrder and counts only published events", async () => {
      prisma.category.findMany.mockResolvedValue([
        { slug: "concerts", name: "Concerts", _count: { events: 7 } },
        { slug: "comedy", name: "Comedy", _count: { events: 2 } },
      ]);

      await expect(service.findCategoriesWithCounts()).resolves.toEqual([
        { slug: "concerts", name: "Concerts", eventCount: 7 },
        { slug: "comedy", name: "Comedy", eventCount: 2 },
      ]);
      expect(prisma.category.findMany).toHaveBeenCalledTimes(1);
      expect(prisma.category.findMany).toHaveBeenCalledWith({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          slug: true,
          name: true,
          _count: { select: { events: { where: { status: EventStatus.PUBLISHED } } } },
        },
      });
    });

    it("returns an empty list when there are no categories", async () => {
      prisma.category.findMany.mockResolvedValue([]);

      await expect(service.findCategoriesWithCounts()).resolves.toEqual([]);
    });
  });

  describe("findFilterOptions", () => {
    const publishedVenueQuery = {
      where: { events: { some: { status: EventStatus.PUBLISHED } } },
      distinct: ["city"],
      orderBy: { city: "asc" },
      select: { city: true },
    };

    it("queries distinct cities from venues with published events", async () => {
      prisma.venue.findMany.mockResolvedValue([]);

      await expect(service.findFilterOptions()).resolves.toEqual({ cities: [] });
      expect(prisma.venue.findMany).toHaveBeenCalledTimes(1);
      expect(prisma.venue.findMany).toHaveBeenCalledWith(publishedVenueQuery);
    });

    it("case-insensitively deduplicates cities into deterministic value/label options", async () => {
      const venues = [
        { city: "Taipei" },
        { city: "kaohsiung" },
        { city: "TAIPEI" },
        { city: "Kaohsiung" },
        { city: "Taichung" },
      ];
      prisma.venue.findMany
        .mockResolvedValueOnce(venues)
        .mockResolvedValueOnce([...venues].reverse());

      const first = await service.findFilterOptions();
      const second = await service.findFilterOptions();

      expect(first).toEqual(second);
      expect(first.cities).toHaveLength(3);
      expect(first.cities.map(({ value }) => value.toLowerCase())).toEqual([
        "kaohsiung",
        "taichung",
        "taipei",
      ]);
      expect(first.cities.every(({ value, label }) => value === label && value.length > 0)).toBe(
        true,
      );
      expect(eventFiltersSchema.safeParse(first).success).toBe(true);
    });
  });
});

describe("EventsService public event list", () => {
  let prisma: MockPrisma;
  let service: EventsService;

  beforeEach(() => {
    prisma = createPrismaMock();
    prisma.$queryRaw.mockResolvedValue([]);
    prisma.event.findMany.mockResolvedValue([]);
    service = new EventsService(prisma as unknown as PrismaService);
  });

  it("uses the raw sorted IDs to hydrate summaries in database order", async () => {
    const first = makeEvent("first", { id: "11111111-1111-4111-8111-111111111111" });
    const second = makeEvent("second", { id: "22222222-2222-4222-8222-222222222222" });
    prisma.$queryRaw.mockResolvedValue([
      { id: second.id, totalItems: 2 },
      { id: first.id, totalItems: 2 },
    ]);
    // A plain findMany has no guaranteed order: the raw row order must win.
    prisma.event.findMany.mockResolvedValue([first, second]);

    const response = await service.findMany(makeQuery(), NOW);

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(prisma.event.findMany).toHaveBeenCalledTimes(1);
    expect(prisma.event.findMany).toHaveBeenCalledWith({
      where: { id: { in: [second.id, first.id] } },
      select: eventSummarySelect,
    });
    expect(response.events).toEqual([expectedSummary(second), expectedSummary(first)]);
    expect(response.pagination).toEqual({ page: 1, pageSize: 20, totalItems: 2, totalPages: 1 });
  });

  it("passes sort, filters and offsets into the raw SQL query", async () => {
    await service.findMany(
      makeQuery({
        sort: "title,-price",
        category: "comedy",
        city: "Taipei",
        search: "jazz",
        starts_after: "2026-07-01T00:00:00Z",
        page: 3,
        pageSize: 10,
      }),
      NOW,
    );

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    const sql = prisma.$queryRaw.mock.calls[0]?.[0] as {
      strings: string[];
      values: unknown[];
    };
    const text = sql.strings.join("?");
    expect(text).toContain(
      'ORDER BY matched."name" ASC, matched."minPriceMinor" DESC NULLS LAST, matched."id" ASC',
    );
    expect(text).toContain("OFFSET ? LIMIT ?");
    expect(sql.values).toEqual(expect.arrayContaining(["comedy", "Taipei", 20, 10]));
    expect(prisma.event.findMany).not.toHaveBeenCalled();
  });

  it("skips IDs that were not hydrated and reports totalItems from the raw rows", async () => {
    const found = makeEvent("found", { id: "22222222-2222-4222-8222-222222222222" });
    prisma.$queryRaw.mockResolvedValue([
      { id: found.id, totalItems: 45 },
      { id: "99999999-9999-4999-8999-999999999999", totalItems: 45 },
    ]);
    prisma.event.findMany.mockResolvedValue([found]);

    const response = await service.findMany(makeQuery({ page: 2, pageSize: 20 }), NOW);

    expect(response.events).toEqual([expectedSummary(found)]);
    expect(response.pagination).toEqual({ page: 2, pageSize: 20, totalItems: 45, totalPages: 3 });
  });

  it("clamps page and pageSize to a minimum of one", async () => {
    const response = await service.findMany(makeQuery({ page: -3, pageSize: 0 }), NOW);

    const sql = prisma.$queryRaw.mock.calls[0]?.[0] as { values: unknown[] };
    expect(sql.values.slice(-2)).toEqual([0, 1]);
    expect(response.pagination).toEqual({
      page: 1,
      pageSize: 1,
      totalItems: 0,
      totalPages: 0,
    });
  });

  it("caps pageSize at 100 with the matching SQL limit", async () => {
    const response = await service.findMany(makeQuery({ pageSize: 500 }), NOW);

    const sql = prisma.$queryRaw.mock.calls[0]?.[0] as { values: unknown[] };
    expect(sql.values.slice(-2)).toEqual([0, 100]);
    expect(response.pagination.pageSize).toBe(100);
  });

  it("returns an empty list with zeroed pagination when no rows match", async () => {
    const response = await service.findMany(makeQuery(), NOW);

    expect(prisma.event.findMany).not.toHaveBeenCalled();
    expect(response).toEqual({
      events: [],
      pagination: { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 },
    });
  });
});

describe("EventsService event detail", () => {
  let prisma: MockPrisma;
  let service: EventsService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new EventsService(prisma as unknown as PrismaService);
  });

  const publicStatuses = [EventStatus.PUBLISHED, EventStatus.CANCELLED, EventStatus.POSTPONED];

  it("looks up the id with the public statuses and the detail select", async () => {
    prisma.event.findFirst.mockResolvedValue(makeDetailEvent("jazz-night"));

    await service.findById(EVENT_ID, NOW);

    expect(prisma.event.findFirst).toHaveBeenCalledTimes(1);
    expect(prisma.event.findFirst).toHaveBeenCalledWith({
      where: { id: EVENT_ID, status: { in: publicStatuses } },
      select: eventDetailSelect,
    });
  });

  it("maps the full detail contract including category count, venue, sections and ticketing", async () => {
    const event = makeDetailEvent("jazz-night", {
      subtitle: "A night of jazz",
      description: "Live jazz in the city.",
      coverImageUrl: null,
      coverImageAlt: null,
      salesStartsAt: at(-1),
      salesEndsAt: at(2),
      endsAt: at(3),
    });
    prisma.event.findFirst.mockResolvedValue(event);

    const detail = await service.findById(EVENT_ID, NOW);

    expect(detail).toEqual({
      id: event.id,
      slug: "jazz-night",
      title: "Event",
      subtitle: "A night of jazz",
      description: "Live jazz in the city.",
      category: { slug: "concerts", name: "Concerts", eventCount: 5 },
      eventLifecycle: "upcoming",
      startsAt: "2026-07-01T10:00:00.000Z",
      endsAt: at(3).toISOString(),
      doorsAt: at(-2).toISOString(),
      minimumAge: 18,
      timeZone: "Asia/Taipei",
      venue: {
        id: VENUE_ID,
        slug: "taipei-hall",
        name: "Taipei Hall",
        address: "1 Taipei Ave",
        city: "Taipei",
      },
      images: { cover: { src: "", alt: "Event" } },
      ticketing: {
        availability: "available",
        onSaleAt: at(-1).toISOString(),
        salesEndAt: at(2).toISOString(),
        startingPriceMinor: 100000,
        currencyCode: "TWD",
        minTicketsPerOrder: 1,
        maxTicketsPerOrder: 8,
        waitlistEnabled: false,
        reminderEnabled: false,
      },
      sections: [
        {
          id: SECTION_ID,
          name: "Main Floor",
          priceMinor: 100000,
          capacity: 1,
          availability: "available",
          remainingCount: 1,
        },
      ],
    });
    expect(eventDetailSchema.safeParse(detail).success).toBe(true);
  });

  it("derives ticketing status from the injected now", async () => {
    const event = makeDetailEvent("jazz-night", {
      salesStartsAt: at(1),
      salesEndsAt: at(2),
      endsAt: at(3),
      eventSeats: [makeDetailSeat({ priceMinor: 250000 })],
      _count: { eventSeats: 3 },
    });
    prisma.event.findFirst.mockResolvedValue(event);

    const detail = await service.findById(EVENT_ID, NOW);

    expect(detail.ticketing.availability).toBe("not_available");
    expect(detail.ticketing.startingPriceMinor).toBe(250000);
  });

  it("returns cancelled and postponed events with unavailable ticketing", async () => {
    prisma.event.findFirst
      .mockResolvedValueOnce(makeDetailEvent("cancelled-show", { status: EventStatus.CANCELLED }))
      .mockResolvedValueOnce(makeDetailEvent("postponed-show", { status: EventStatus.POSTPONED }));

    const cancelled = await service.findById(EVENT_ID, NOW);
    const postponed = await service.findById(EVENT_ID, NOW);

    expect(cancelled.eventLifecycle).toBe("cancelled");
    expect(cancelled.ticketing.availability).toBe("not_available");
    expect(postponed.eventLifecycle).toBe("postponed");
    expect(postponed.ticketing.availability).toBe("not_available");
    expect(prisma.event.findFirst).toHaveBeenCalledWith({
      where: { id: EVENT_ID, status: { in: publicStatuses } },
      select: eventDetailSelect,
    });
  });

  it("throws NotFoundException when the id does not match any event", async () => {
    prisma.event.findFirst.mockResolvedValue(null);

    await expect(service.findById(MISSING_EVENT_ID, NOW)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.findById(MISSING_EVENT_ID, NOW)).rejects.toThrow(
      `Event with id "${MISSING_EVENT_ID}" was not found`,
    );
  });

  it("does not expose a draft event because the lookup only allows public statuses", async () => {
    prisma.event.findFirst.mockResolvedValue(null);

    await expect(service.findById(DRAFT_EVENT_ID, NOW)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.event.findFirst).toHaveBeenCalledWith({
      where: { id: DRAFT_EVENT_ID, status: { in: publicStatuses } },
      select: eventDetailSelect,
    });
    expect(publicStatuses).not.toContain(EventStatus.DRAFT);
  });
});
