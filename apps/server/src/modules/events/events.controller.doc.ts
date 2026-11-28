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

export function GetEventDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Event detail",
      description: "Return the public detail for a published event by its slug.",
    }),
    ApiOkResponse({
      content: { "application/json": { schema: responseRef("EventDetail") } },
    }),
    ApiNotFoundResponse({
      description: "No published event matches the given slug.",
    }),
  );
}
