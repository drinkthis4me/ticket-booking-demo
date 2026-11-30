import { Public } from "@nestjs/authentication";
import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { eventIdSchema, eventListQuerySchema } from "@ticket-booking/types";
import type {
  EventDetailDto,
  EventFiltersDto,
  EventListQueryDto,
  EventListResponse,
} from "@ticket-booking/types";
import { API_TAGS } from "@/core/swagger/api-tags";
import { GetEventDoc, GetEventFiltersDoc, ListEventsDoc } from "./events.controller.doc";
import { EventsService } from "./events.service";

@Public()
@ApiTags(API_TAGS.Events.name)
@Controller("events")
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  @ListEventsDoc()
  findMany(
    @Query({ schema: eventListQuerySchema }) query: EventListQueryDto,
  ): Promise<EventListResponse> {
    return this.eventsService.findMany(query);
  }

  // Keep the static route ahead of the ":id" route so "filters" is not parsed as an id.
  @Get("filters")
  @GetEventFiltersDoc()
  findFilters(): Promise<EventFiltersDto> {
    return this.eventsService.findFilterOptions();
  }

  @Get(":id")
  @GetEventDoc()
  findById(@Param("id", { schema: eventIdSchema }) id: string): Promise<EventDetailDto> {
    return this.eventsService.findById(id);
  }
}
