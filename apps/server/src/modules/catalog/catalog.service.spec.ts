import type { CategoryDto } from "@ticket-booking/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EventStatus } from "@/generated/prisma/enums";
import type { EventSummarySource } from "../events/event-summary.source";
import type { EventsService } from "../events/events.service";
import { CatalogService } from "./catalog.service";

const NOW = new Date("2026-06-15T12:00:00.000Z");
const at = (hoursFromNow: number) => new Date(NOW.getTime() + hoursFromNow * 60 * 60 * 1000);

const categories: CategoryDto[] = [
  { slug: "concerts", name: "Concerts", eventCount: 8 },
  { slug: "comedy", name: "Comedy", eventCount: 3 },
];

function makeEvent(id: string, slug: string, name: string): EventSummarySource {
  return {
    id,
    slug,
    name,
    status: EventStatus.PUBLISHED,
    currencyCode: "TWD",
    coverImageUrl: `https://cdn.example/${slug}.jpg`,
    coverImageAlt: `${name} poster`,
    timeZone: "Asia/Taipei",
    startsAt: at(24),
    publishedAt: at(-48),
    endsAt: at(26),
    salesStartsAt: at(-24),
    salesEndsAt: at(25),
    category: { slug: "concerts", name: "Concerts" },
    venue: { name: "Taipei Hall", city: "Taipei" },
    eventSeats: [{ priceMinor: 100000 }],
    _count: { eventSeats: 10 },
  };
}

/** Explicit expected DTO, independent of the production mapper implementation. */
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

describe("CatalogService.getHomeCatalog", () => {
  let eventsService: {
    findCategoriesWithCounts: ReturnType<typeof vi.fn>;
    findFeatured: ReturnType<typeof vi.fn>;
    findHomeEvents: ReturnType<typeof vi.fn>;
    findRecentAnnouncements: ReturnType<typeof vi.fn>;
  };
  let service: CatalogService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);

    eventsService = {
      findCategoriesWithCounts: vi.fn(),
      findFeatured: vi.fn(),
      findHomeEvents: vi.fn(),
      findRecentAnnouncements: vi.fn(),
    };
    service = new CatalogService(eventsService as unknown as EventsService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("calls all four queries and maps the featured and listed events", async () => {
    const featured = makeEvent(
      "11111111-1111-4111-8111-111111111111",
      "featured-show",
      "Featured Show",
    );
    const homeEvents = [
      makeEvent("22222222-2222-4222-8222-222222222222", "concert-a", "Concert A"),
      makeEvent("33333333-3333-4333-8333-333333333333", "concert-b", "Concert B"),
    ];
    const announcements = [
      makeEvent("44444444-4444-4444-8444-444444444444", "announcement", "Announcement"),
    ];

    eventsService.findCategoriesWithCounts.mockResolvedValue(categories);
    eventsService.findFeatured.mockResolvedValue(featured);
    eventsService.findHomeEvents.mockResolvedValue(homeEvents);
    eventsService.findRecentAnnouncements.mockResolvedValue(announcements);

    await expect(service.getHomeCatalog()).resolves.toEqual({
      categories,
      featuredEvent: expectedSummary(featured),
      events: homeEvents.map(expectedSummary),
      announcements: announcements.map(expectedSummary),
    });

    expect(eventsService.findCategoriesWithCounts).toHaveBeenCalledTimes(1);
    expect(eventsService.findFeatured).toHaveBeenCalledTimes(1);
    expect(eventsService.findHomeEvents).toHaveBeenCalledTimes(1);
    expect(eventsService.findRecentAnnouncements).toHaveBeenCalledTimes(1);
  });

  it("returns a null featuredEvent when no placement is active", async () => {
    const homeEvents = [makeEvent("55555555-5555-4555-8555-555555555555", "home", "Home Event")];
    const announcements = [makeEvent("66666666-6666-4666-8666-666666666666", "news", "News Event")];

    eventsService.findCategoriesWithCounts.mockResolvedValue(categories);
    eventsService.findFeatured.mockResolvedValue(null);
    eventsService.findHomeEvents.mockResolvedValue(homeEvents);
    eventsService.findRecentAnnouncements.mockResolvedValue(announcements);

    const catalog = await service.getHomeCatalog();

    expect(catalog.featuredEvent).toBeNull();
    expect(catalog.categories).toEqual(categories);
    expect(catalog.events).toEqual(homeEvents.map(expectedSummary));
    expect(catalog.announcements).toEqual(announcements.map(expectedSummary));
    expect(eventsService.findCategoriesWithCounts).toHaveBeenCalledTimes(1);
    expect(eventsService.findFeatured).toHaveBeenCalledTimes(1);
    expect(eventsService.findHomeEvents).toHaveBeenCalledTimes(1);
    expect(eventsService.findRecentAnnouncements).toHaveBeenCalledTimes(1);
  });
});
