import { applyDecorators } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
} from "@nestjs/swagger";
import { responseRef } from "@/core/swagger/response-schemas";

export function ListEventsDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "List events",
      description:
        "Browse published events. Supports category, city, text and start-time range filters, multi-key sorting (`sort=title,-price`) and page-based pagination. Sort keys: title, price, upcoming, recently_announced; prefix with - for descending. Date-range filters use ISO-8601 timestamps with an explicit offset and a half-open interval (start <= startsAt < end).",
    }),
    ApiOkResponse({
      content: { "application/json": { schema: responseRef("EventList") } },
    }),
    ApiBadRequestResponse({
      description: "Invalid query params.",
    }),
  );
}

export function GetEventFiltersDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Event filter options",
      description:
        "Return dynamic filter option values, currently the cities with published events.",
    }),
    ApiOkResponse({
      content: { "application/json": { schema: responseRef("EventFilters") } },
    }),
  );
}

export function GetEventDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Event detail",
      description:
        "Return the public detail for an event by its id. Published, cancelled and postponed events are available; drafts are not.",
    }),
    ApiOkResponse({
      content: { "application/json": { schema: responseRef("EventDetail") } },
    }),
    ApiBadRequestResponse({
      description: "Invalid event id.",
    }),
    ApiNotFoundResponse({
      description: "No event detail matches the given id.",
    }),
  );
}
