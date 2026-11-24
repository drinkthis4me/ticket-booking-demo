import { Public } from "@nestjs/authentication";
import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { eventListQuerySchema } from "@ticket-booking/types";
import type { EventDetailDto, EventListQueryDto, EventListResponse } from "@ticket-booking/types";
import { API_TAGS } from "@/core/swagger/api-tags";
import { GetEventDoc, ListEventsDoc } from "./events.controller.doc";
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

  @Get(":slug")
  @GetEventDoc()
  findBySlug(@Param("slug") slug: string): Promise<EventDetailDto> {
    return this.eventsService.findBySlug(slug);
  }
}
