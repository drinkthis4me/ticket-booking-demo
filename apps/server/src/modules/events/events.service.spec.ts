import { NotFoundException } from "@nestjs/common";
import { eventDetailSchema, type EventListQueryDto } from "@ticket-booking/types";
import type { PrismaService } from "@/core/prisma/prisma.service";
import { EventPlacementType, EventStatus } from "@/generated/prisma/enums";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eventDetailSelect, type EventDetailSource } from "./event-detail.source";
import { eventSummarySelect, type EventSummarySource } from "./event-summary.source";
import { EventsService } from "./events.service";

const NOW = new Date("2026-06-15T12:00:00.000Z");
const at = (hoursFromNow: number) => new Date(NOW.getTime() + hoursFromNow * 60 * 60 * 1000);
const activeWindow = {
  OR: [{ startsAt: null }, { startsAt: { lte: NOW } }],
  AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: NOW } }] }],
};

function makeEvent(slug: string, overrides: Partial<EventSummarySource> = {}): EventSummarySource {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    slug,
    name: "Event",
    status: EventStatus.PUBLISHED,
    currencyCode: "TWD",
    coverImageUrl: null,
    coverImageAlt: null,
    timeZone: "Asia/Taipei",
    startsAt: new Date("2026-07-01T10:00:00.000Z"),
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

function makeDetailEvent(
  slug: string,
  overrides: Partial<EventDetailSource> = {},
): EventDetailSource {
  const base = makeEvent(slug);
  return {
    ...base,
    subtitle: "A night of jazz",
    description: "Live jazz in the city.",
    category: { slug: base.category.slug, name: base.category.name, _count: { events: 5 } },
    venue: {
      id: "22222222-2222-4222-8222-222222222222",
      name: base.venue.name,
      address: "1 Taipei Ave",
      city: base.venue.city,
    },
    ...overrides,
  };
}

function makeQuery(overrides: Partial<EventListQueryDto> = {}): EventListQueryDto {
  return { sortBy: "date", page: 1, pageSize: 20, ...overrides };
}

/** Explicit expected DTO, independent of the production mapper. */
function expectedSummary(event: EventSummarySource) {
  return {
    id: event.id,
    slug: event.slug,
    title: event.name,
    category: event.category.slug,
    startsAt: event.startsAt.toISOString(),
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
  eventPlacement: { findFirst: ReturnType<typeof vi.fn>; findMany: ReturnType<typeof vi.fn> };
  event: {
    findMany: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
    findFirst: ReturnType<typeof vi.fn>;
  };
  category: { findMany: ReturnType<typeof vi.fn> };
};

function createPrismaMock(): MockPrisma {
  return {
    eventPlacement: { findFirst: vi.fn(), findMany: vi.fn() },
    event: { findMany: vi.fn(), count: vi.fn(), findFirst: vi.fn() },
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
});

describe("EventsService public event list", () => {
  let prisma: MockPrisma;
  let service: EventsService;

  beforeEach(() => {
    prisma = createPrismaMock();
    prisma.event.findMany.mockResolvedValue([]);
    prisma.event.count.mockResolvedValue(0);
    service = new EventsService(prisma as unknown as PrismaService);
  });

  it("queries published events only, with no filters for blank search input", async () => {
    await service.findMany(makeQuery({ search: "   " }), NOW);

    expect(prisma.event.findMany).toHaveBeenCalledWith({
      where: { status: EventStatus.PUBLISHED },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      skip: 0,
      take: 20,
      select: eventSummarySelect,
    });
    expect(prisma.event.count).toHaveBeenCalledWith({ where: { status: EventStatus.PUBLISHED } });
  });

  it("filters on the category slug value", async () => {
    await service.findMany(makeQuery({ category: "comedy" }), NOW);

    const where = { status: EventStatus.PUBLISHED, category: { slug: "comedy" } };
    expect(prisma.event.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where, select: eventSummarySelect }),
    );
    expect(prisma.event.count).toHaveBeenCalledWith({ where });
  });

  it("filters the venue city case-insensitively with an equals comparison", async () => {
    await service.findMany(makeQuery({ city: "taipei" }), NOW);

    const where = {
      status: EventStatus.PUBLISHED,
      venue: { city: { equals: "taipei", mode: "insensitive" } },
    };
    expect(prisma.event.findMany).toHaveBeenCalledWith(expect.objectContaining({ where }));
    expect(prisma.event.count).toHaveBeenCalledWith({ where });
  });

  it("trims the search term and searches names, descriptions and venue fields case-insensitively", async () => {
    await service.findMany(makeQuery({ search: "  jazz night  " }), NOW);

    const where = {
      status: EventStatus.PUBLISHED,
      OR: [
        { name: { contains: "jazz night", mode: "insensitive" } },
        { subtitle: { contains: "jazz night", mode: "insensitive" } },
        { description: { contains: "jazz night", mode: "insensitive" } },
        { venue: { name: { contains: "jazz night", mode: "insensitive" } } },
        { venue: { city: { contains: "jazz night", mode: "insensitive" } } },
      ],
    };
    expect(prisma.event.findMany).toHaveBeenCalledWith(expect.objectContaining({ where }));
    expect(prisma.event.count).toHaveBeenCalledWith({ where });
  });

  it("sorts by date ascending with the tie-break and lets the database paginate", async () => {
    const events = [makeEvent("first"), makeEvent("second")];
    prisma.event.findMany.mockResolvedValue(events);
    prisma.event.count.mockResolvedValue(2);

    const response = await service.findMany(makeQuery({ page: 3, pageSize: 10 }), NOW);

    expect(prisma.event.findMany).toHaveBeenCalledWith({
      where: { status: EventStatus.PUBLISHED },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      skip: 20,
      take: 10,
      select: eventSummarySelect,
    });
    expect(response.events).toEqual(events.map(expectedSummary));
  });

  it("sorts recent events by publishedAt, then createdAt and id", async () => {
    await service.findMany(makeQuery({ sortBy: "recent" }), NOW);

    expect(prisma.event.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [
          { publishedAt: { sort: "desc", nulls: "last" } },
          { createdAt: "desc" },
          { id: "asc" },
        ],
      }),
    );
  });

  it("sorts by cheapest available seat, puts sold-out events last and slices for pagination", async () => {
    const cheap = makeEvent("cheap", { eventSeats: [{ priceMinor: 100000 }] });
    const mid = makeEvent("mid", { eventSeats: [{ priceMinor: 250000 }] });
    const expensive = makeEvent("expensive", { eventSeats: [{ priceMinor: 500000 }] });
    const soldOut = makeEvent("sold-out", { eventSeats: [], _count: { eventSeats: 0 } });
    prisma.event.findMany.mockResolvedValue([expensive, soldOut, cheap, mid]);
    prisma.event.count.mockResolvedValue(4);

    const response = await service.findMany(
      makeQuery({ sortBy: "price", page: 2, pageSize: 2 }),
      NOW,
    );

    expect(prisma.event.findMany).toHaveBeenCalledWith({
      where: { status: EventStatus.PUBLISHED },
      select: eventSummarySelect,
    });
    expect(prisma.event.count).not.toHaveBeenCalled();
    expect(response.events.map((event) => event.slug)).toEqual(["expensive", "sold-out"]);
    expect(response.pagination).toEqual({ page: 2, pageSize: 2, totalItems: 4, totalPages: 2 });
  });

  it("breaks price ties by start time and then id", async () => {
    const later = makeEvent("later", {
      id: "33333333-3333-4333-8333-333333333333",
      startsAt: at(48),
    });
    const earlier = makeEvent("earlier", {
      id: "22222222-2222-4222-8222-222222222222",
      startsAt: at(24),
    });
    const sameTimeHigherId = makeEvent("higher-id", {
      id: "44444444-4444-4444-8444-444444444444",
      startsAt: at(24),
    });
    prisma.event.findMany.mockResolvedValue([later, sameTimeHigherId, earlier]);

    const response = await service.findMany(makeQuery({ sortBy: "price" }), NOW);

    expect(response.events.map((event) => event.slug)).toEqual(["earlier", "higher-id", "later"]);
  });

  it("clamps page and pageSize to a minimum of one", async () => {
    const response = await service.findMany(makeQuery({ page: -3, pageSize: 0 }), NOW);

    expect(prisma.event.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 1 }),
    );
    expect(response.pagination).toEqual({
      page: 1,
      pageSize: 1,
      totalItems: 0,
      totalPages: 0,
    });
  });

  it("caps pageSize at 100", async () => {
    const response = await service.findMany(makeQuery({ pageSize: 500 }), NOW);

    expect(prisma.event.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 100 }),
    );
    expect(response.pagination.pageSize).toBe(100);
  });

  it("reports the database count and rounds totalPages up", async () => {
    prisma.event.count.mockResolvedValue(45);

    const response = await service.findMany(makeQuery({ page: 2, pageSize: 20 }), NOW);

    expect(response.pagination).toEqual({ page: 2, pageSize: 20, totalItems: 45, totalPages: 3 });
  });

  it("returns an empty list with zeroed pagination when no events match", async () => {
    prisma.event.findMany.mockResolvedValue([]);
    prisma.event.count.mockResolvedValue(0);

    const response = await service.findMany(makeQuery(), NOW);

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

  it("looks up the slug with a published-only where clause and the detail select", async () => {
    prisma.event.findFirst.mockResolvedValue(makeDetailEvent("jazz-night"));

    await service.findBySlug("jazz-night", NOW);

    expect(prisma.event.findFirst).toHaveBeenCalledTimes(1);
    expect(prisma.event.findFirst).toHaveBeenCalledWith({
      where: { slug: "jazz-night", status: EventStatus.PUBLISHED },
      select: eventDetailSelect,
    });
  });

  it("maps the full detail contract including category count, venue and ticketing", async () => {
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

    const detail = await service.findBySlug("jazz-night", NOW);

    expect(detail).toEqual({
      id: event.id,
      slug: "jazz-night",
      title: "Event",
      subtitle: "A night of jazz",
      description: "Live jazz in the city.",
      category: { slug: "concerts", name: "Concerts", eventCount: 5 },
      startsAt: "2026-07-01T10:00:00.000Z",
      endsAt: at(3).toISOString(),
      timeZone: "Asia/Taipei",
      venue: {
        id: "22222222-2222-4222-8222-222222222222",
        name: "Taipei Hall",
        address: "1 Taipei Ave",
        city: "Taipei",
      },
      images: { cover: { src: "", alt: "Event" } },
      ticketing: {
        availability: "low",
        onSaleAt: at(-1).toISOString(),
        salesEndAt: at(2).toISOString(),
        startingPriceMinor: 100000,
        currencyCode: "TWD",
        minTicketsPerOrder: 1,
        maxTicketsPerOrder: 8,
      },
    });
    expect(eventDetailSchema.safeParse(detail).success).toBe(true);
  });

  it("derives ticketing status from the injected now", async () => {
    const event = makeDetailEvent("jazz-night", {
      salesStartsAt: at(1),
      salesEndsAt: at(2),
      endsAt: at(3),
      eventSeats: [{ priceMinor: 250000 }],
      _count: { eventSeats: 3 },
    });
    prisma.event.findFirst.mockResolvedValue(event);

    const detail = await service.findBySlug("jazz-night", NOW);

    expect(detail.ticketing.availability).toBe("not_available");
    expect(detail.ticketing.startingPriceMinor).toBe(250000);
  });

  it("throws NotFoundException when the slug does not match any event", async () => {
    prisma.event.findFirst.mockResolvedValue(null);

    await expect(service.findBySlug("missing", NOW)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.findBySlug("missing", NOW)).rejects.toThrow(
      'Event with slug "missing" was not found',
    );
  });

  it("does not expose a draft event because the lookup is published-only", async () => {
    prisma.event.findFirst.mockResolvedValue(null);

    await expect(service.findBySlug("draft", NOW)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.event.findFirst).toHaveBeenCalledWith({
      where: { slug: "draft", status: EventStatus.PUBLISHED },
      select: eventDetailSelect,
    });
  });
});
