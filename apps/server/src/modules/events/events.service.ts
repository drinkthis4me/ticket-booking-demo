import { Injectable, NotFoundException } from "@nestjs/common";
import { EventPlacementType, EventStatus } from "@/generated/prisma/enums";
import { PrismaService } from "@/core/prisma/prisma.service";
import { toEventDetail, toEventSummary } from "@/modules/events/event.mapper";
import type {
  CategoryDto,
  EventDetailDto,
  EventFiltersDto,
  EventListQueryDto,
  EventListResponse,
} from "@ticket-booking/types";
import { eventDetailSelect } from "./event-detail.source";
import {
  buildEventListIdsQuery,
  normalizePagination,
  orderEventsByIds,
  type SortedEventIdsRow,
} from "./event-list-query";
import { eventSummarySelect, type EventSummarySource } from "./event-summary.source";

const HOME_ANNOUNCEMENTS_LIMIT = 3;

function toCityFilterOptions(cities: string[]): EventFiltersDto["cities"] {
  const byCaseInsensitiveKey = new Map<string, string>();
  const orderedCities = [...cities].sort((a, b) => a.localeCompare(b));

  for (const city of orderedCities) {
    const key = city.toLowerCase();
    if (!byCaseInsensitiveKey.has(key)) {
      byCaseInsensitiveKey.set(key, city);
    }
  }

  return [...byCaseInsensitiveKey.values()].map((city) => ({ value: city, label: city }));
}

/** Placements outside their optional window are no longer curated for the homepage. */
function activePlacementWindow(now: Date) {
  return {
    OR: [{ startsAt: null }, { startsAt: { lte: now } }],
    AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: now } }] }],
  };
}

function buildListResponse(
  events: EventSummarySource[],
  totalItems: number,
  page: number,
  pageSize: number,
  now: Date,
): EventListResponse {
  return {
    events: events.map((event) => toEventSummary(event, now)),
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    },
  };
}

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  // GET /events
  async findMany(query: EventListQueryDto, now: Date = new Date()): Promise<EventListResponse> {
    const { page, pageSize } = normalizePagination(query);
    const rows = await this.prisma.$queryRaw<SortedEventIdsRow[]>(buildEventListIdsQuery(query));
    const ids = rows.map((row) => row.id);
    const events = ids.length
      ? await this.prisma.event.findMany({ where: { id: { in: ids } }, select: eventSummarySelect })
      : [];

    return buildListResponse(
      orderEventsByIds(ids, events),
      rows[0]?.totalItems ?? 0,
      page,
      pageSize,
      now,
    );
  }

  // GET /events/:id
  async findById(id: string, now: Date = new Date()): Promise<EventDetailDto> {
    const event = await this.prisma.event.findFirst({
      where: {
        id,
        // Cancelled and postponed shows keep a detail page for refund information.
        status: {
          in: [EventStatus.PUBLISHED, EventStatus.CANCELLED, EventStatus.POSTPONED],
        },
      },
      select: eventDetailSelect,
    });

    if (!event) {
      throw new NotFoundException(`Event with id "${id}" was not found`);
    }

    return toEventDetail(event, now);
  }

  // GET /events/filters
  async findFilterOptions(): Promise<EventFiltersDto> {
    const venues = await this.prisma.venue.findMany({
      where: { events: { some: { status: EventStatus.PUBLISHED } } },
      distinct: ["city"],
      orderBy: { city: "asc" },
      select: { city: true },
    });

    return { cities: toCityFilterOptions(venues.map(({ city }) => city)) };
  }

  async findFeatured(now: Date = new Date()): Promise<EventSummarySource | null> {
    const placement = await this.prisma.eventPlacement.findFirst({
      where: {
        type: EventPlacementType.HOME_FEATURED,
        ...activePlacementWindow(now),
        event: { status: EventStatus.PUBLISHED },
      },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      select: { event: { select: eventSummarySelect } },
    });

    return placement?.event ?? null;
  }

  async findHomeEvents(now: Date = new Date()): Promise<EventSummarySource[]> {
    const placements = await this.prisma.eventPlacement.findMany({
      where: {
        type: EventPlacementType.HOME_EVENTS,
        ...activePlacementWindow(now),
        event: { status: EventStatus.PUBLISHED },
      },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      select: { event: { select: eventSummarySelect } },
    });

    return placements.map(({ event }) => event);
  }

  async findRecentAnnouncements(): Promise<EventSummarySource[]> {
    return this.prisma.event.findMany({
      where: { status: EventStatus.PUBLISHED, publishedAt: { not: null } },
      orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
      take: HOME_ANNOUNCEMENTS_LIMIT,
      select: eventSummarySelect,
    });
  }

  async findCategoriesWithCounts(): Promise<CategoryDto[]> {
    const categories = await this.prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        slug: true,
        name: true,
        _count: { select: { events: { where: { status: EventStatus.PUBLISHED } } } },
      },
    });

    return categories.map(({ slug, name, _count }) => ({
      slug: slug as CategoryDto["slug"],
      name,
      eventCount: _count.events,
    }));
  }
}
