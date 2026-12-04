import { Injectable } from "@nestjs/common";
import type { CategoryDto, EventCatalogDto } from "@ticket-booking/types";
import { EventStatus } from "@/generated/prisma/enums";
import { PrismaService } from "@/core/prisma/prisma.service";
import { EventsService } from "../events/events.service";

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
  ) {}

  async getHomeCatalog(): Promise<EventCatalogDto> {
    const [categories, featuredEvent, events, announcements] = await Promise.all([
      this.findCategoriesWithCounts(),
      this.eventsService.findFeatured(),
      this.eventsService.findHomeEvents(),
      this.eventsService.findRecentAnnouncements(),
    ]);

    return {
      categories,
      featuredEvent,
      events,
      announcements,
    };
  }

  private async findCategoriesWithCounts(): Promise<CategoryDto[]> {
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
