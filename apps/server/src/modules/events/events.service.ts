import { Injectable, NotFoundException } from "@nestjs/common";
import type { Prisma } from "@/generated/prisma/client";
import { EventPlacementType, EventStatus } from "@/generated/prisma/enums";
import { PrismaService } from "@/core/prisma/prisma.service";
import { toEventDetail, toEventSummary } from "@/modules/catalog/event.mapper";
import { MAX_PAGE_SIZE } from "@ticket-booking/types";
import type {
  CategoryDto,
  EventDetailDto,
  EventListQueryDto,
  EventListResponse,
} from "@ticket-booking/types";
import { eventDetailSelect } from "./event-detail.source";
import { eventSummarySelect, type EventSummarySource } from "./event-summary.source";

const HOME_ANNOUNCEMENTS_LIMIT = 3;

/** Placements outside their optional window are no longer curated for the homepage. */
function activePlacementWindow(now: Date) {
  return {
    OR: [{ startsAt: null }, { startsAt: { lte: now } }],
    AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: now } }] }],
  };
}

function buildEventWhere(query: EventListQueryDto): Prisma.EventWhereInput {
  const where: Prisma.EventWhereInput = { status: EventStatus.PUBLISHED };

  if (query.category) {
    where.category = { slug: query.category };
  }

  if (query.city) {
    where.venue = { city: { equals: query.city, mode: "insensitive" } };
  }

  const search = query.search?.trim();
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { subtitle: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
      { venue: { name: { contains: search, mode: "insensitive" } } },
      { venue: { city: { contains: search, mode: "insensitive" } } },
    ];
  }

  return where;
}

type DateSort = Exclude<EventListQueryDto["sortBy"], "price">;

function eventOrderBy(sortBy: DateSort): Prisma.EventOrderByWithRelationInput[] {
  if (sortBy === "recent") {
    return [{ publishedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }, { id: "asc" }];
  }

  return [{ startsAt: "asc" }, { id: "asc" }];
}

function cheapestPriceMinor(event: EventSummarySource): number {
  return event.eventSeats[0]?.priceMinor ?? Number.MAX_SAFE_INTEGER;
}

/** Prisma cannot order parents by an aggregate of a to-many relation. */
function compareByPrice(a: EventSummarySource, b: EventSummarySource): number {
  return (
    cheapestPriceMinor(a) - cheapestPriceMinor(b) ||
    a.startsAt.getTime() - b.startsAt.getTime() ||
    a.id.localeCompare(b.id)
  );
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
    const page = Math.max(1, query.page);
    const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, query.pageSize));
    const skip = (page - 1) * pageSize;
    const where = buildEventWhere(query);

    if (query.sortBy === "price") {
      const events = await this.prisma.event.findMany({ where, select: eventSummarySelect });
      const sorted = events.toSorted(compareByPrice);

      return buildListResponse(
        sorted.slice(skip, skip + pageSize),
        events.length,
        page,
        pageSize,
        now,
      );
    }

    const [events, totalItems] = await Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy: eventOrderBy(query.sortBy),
        skip,
        take: pageSize,
        select: eventSummarySelect,
      }),
      this.prisma.event.count({ where }),
    ]);

    return buildListResponse(events, totalItems, page, pageSize, now);
  }

  // GET /events/:slug
  async findBySlug(slug: string, now: Date = new Date()): Promise<EventDetailDto> {
    const event = await this.prisma.event.findFirst({
      where: { slug, status: EventStatus.PUBLISHED },
      select: eventDetailSelect,
    });

    if (!event) {
      throw new NotFoundException(`Event with slug "${slug}" was not found`);
    }

    return toEventDetail(event, now);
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
