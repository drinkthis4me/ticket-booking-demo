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
        "Browse published events. Supports category, city, and text filters, sorting by date, price, or recency, and page-based pagination.",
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
