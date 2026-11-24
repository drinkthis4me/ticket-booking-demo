import { Injectable } from "@nestjs/common";
import type { eventCatalogDto as EventCatalogDto } from "@ticket-booking/types";
import { EventsService } from "../events/events.service";
import { toEventSummary } from "./event.mapper";

@Injectable()
export class CatalogService {
  constructor(private readonly eventsService: EventsService) {}

  async getHomeCatalog(): Promise<EventCatalogDto> {
    const [categories, featuredEvent, events, announcements] = await Promise.all([
      this.eventsService.findCategoriesWithCounts(),
      this.eventsService.findFeatured(),
      this.eventsService.findHomeEvents(),
      this.eventsService.findRecentAnnouncements(),
    ]);

    return {
      categories,
      featuredEvent: featuredEvent ? toEventSummary(featuredEvent) : null,
      events: events.map((event) => toEventSummary(event)),
      announcements: announcements.map((event) => toEventSummary(event)),
    };
  }
}
