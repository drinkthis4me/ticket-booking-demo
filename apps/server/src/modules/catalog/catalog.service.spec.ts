import type { CategoryDto, EventSummaryDto } from "@ticket-booking/types";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EventStatus } from "@/generated/prisma/enums";
import type { PrismaService } from "@/core/prisma/prisma.service";
import type { EventsService } from "../events/events.service";
import { CatalogService } from "./catalog.service";

const categories: CategoryDto[] = [
  { slug: "concerts", name: "Concerts", eventCount: 8 },
  { slug: "comedy", name: "Comedy", eventCount: 3 },
];

const categoryRows = [
  { slug: "concerts", name: "Concerts", _count: { events: 8 } },
  { slug: "comedy", name: "Comedy", _count: { events: 3 } },
];

function makeSummary(id: string, slug: string, title: string): EventSummaryDto {
  return {
    id,
    slug,
    title,
    category: "concerts",
    startsAt: "2026-06-16T12:00:00.000Z",
    publishedAt: "2026-06-13T12:00:00.000Z",
    timeZone: "Asia/Taipei",
    eventLifecycle: "upcoming",
    ticketing: {
      isDiscounted: false,
      onSaleAt: "2026-06-14T12:00:00.000Z",
      startingPriceMinor: 100000,
      currencyCode: "TWD",
    },
    venue: { name: "Taipei Hall", city: "Taipei" },
    image: { src: `https://cdn.example/${slug}.jpg`, alt: `${title} poster` },
  };
}

describe("CatalogService.getHomeCatalog", () => {
  let prisma: {
    category: { findMany: ReturnType<typeof vi.fn> };
  };
  let eventsService: {
    findFeatured: ReturnType<typeof vi.fn>;
    findHomeEvents: ReturnType<typeof vi.fn>;
    findRecentAnnouncements: ReturnType<typeof vi.fn>;
  };
  let service: CatalogService;

  beforeEach(() => {
    prisma = {
      category: { findMany: vi.fn() },
    };
    eventsService = {
      findFeatured: vi.fn(),
      findHomeEvents: vi.fn(),
      findRecentAnnouncements: vi.fn(),
    };
    service = new CatalogService(
      prisma as unknown as PrismaService,
      eventsService as unknown as EventsService,
    );
  });

  it("calls all four queries and returns their results unchanged", async () => {
    const featured = makeSummary(
      "11111111-1111-4111-8111-111111111111",
      "featured-show",
      "Featured Show",
    );
    const homeEvents = [
      makeSummary("22222222-2222-4222-8222-222222222222", "concert-a", "Concert A"),
      makeSummary("33333333-3333-4333-8333-333333333333", "concert-b", "Concert B"),
    ];
    const announcements = [
      makeSummary("44444444-4444-4444-8444-444444444444", "announcement", "Announcement"),
    ];

    prisma.category.findMany.mockResolvedValue(categoryRows);
    eventsService.findFeatured.mockResolvedValue(featured);
    eventsService.findHomeEvents.mockResolvedValue(homeEvents);
    eventsService.findRecentAnnouncements.mockResolvedValue(announcements);

    await expect(service.getHomeCatalog()).resolves.toEqual({
      categories,
      featuredEvent: featured,
      events: homeEvents,
      announcements,
    });

    expect(prisma.category.findMany).toHaveBeenCalledTimes(1);
    expect(prisma.category.findMany).toHaveBeenCalledWith({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        slug: true,
        name: true,
        _count: { select: { events: { where: { status: EventStatus.PUBLISHED } } } },
      },
    });
    expect(eventsService.findFeatured).toHaveBeenCalledTimes(1);
    expect(eventsService.findHomeEvents).toHaveBeenCalledTimes(1);
    expect(eventsService.findRecentAnnouncements).toHaveBeenCalledTimes(1);
  });

  it("returns a null featuredEvent when no placement is active", async () => {
    const homeEvents = [makeSummary("55555555-5555-4555-8555-555555555555", "home", "Home Event")];
    const announcements = [
      makeSummary("66666666-6666-4666-8666-666666666666", "news", "News Event"),
    ];

    prisma.category.findMany.mockResolvedValue(categoryRows);
    eventsService.findFeatured.mockResolvedValue(null);
    eventsService.findHomeEvents.mockResolvedValue(homeEvents);
    eventsService.findRecentAnnouncements.mockResolvedValue(announcements);

    const catalog = await service.getHomeCatalog();

    expect(catalog.featuredEvent).toBeNull();
    expect(catalog.categories).toEqual(categories);
    expect(catalog.events).toEqual(homeEvents);
    expect(catalog.announcements).toEqual(announcements);
    expect(prisma.category.findMany).toHaveBeenCalledTimes(1);
    expect(prisma.category.findMany).toHaveBeenCalledWith({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        slug: true,
        name: true,
        _count: { select: { events: { where: { status: EventStatus.PUBLISHED } } } },
      },
    });
    expect(eventsService.findFeatured).toHaveBeenCalledTimes(1);
    expect(eventsService.findHomeEvents).toHaveBeenCalledTimes(1);
    expect(eventsService.findRecentAnnouncements).toHaveBeenCalledTimes(1);
  });
});
