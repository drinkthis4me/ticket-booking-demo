import { applyDecorators } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
} from "@nestjs/swagger";
import { responseRef } from "@/core/swagger/response-schemas";

export function GetSeatMapDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Get event seat map",
      description:
        "Return the venue seat map for a published event with an active sales window. The response includes event summary, venue layout, map elements, sections, seats, price tiers, and a point-in-time availability snapshot. Each seat includes a stable physical seatId and an eventSeatId for reserve/checkout when the seat is offered for this event. Availability is informational; hold/purchase APIs are authoritative.",
    }),
    ApiOkResponse({
      content: { "application/json": { schema: responseRef("SeatMap") } },
    }),
    ApiBadRequestResponse({
      description: "Invalid event id (INVALID_EVENT_ID).",
    }),
    ApiNotFoundResponse({
      description: "Event does not exist or is not published (EVENT_NOT_FOUND).",
    }),
    ApiConflictResponse({
      description:
        "Seat map is not readable for this event state (EVENT_CANCELLED, SALES_NOT_STARTED, SALES_POSTPONED, SALES_ENDED).",
    }),
    ApiInternalServerErrorResponse({
      description: "Seat map is not configured for the event (SEAT_MAP_NOT_CONFIGURED).",
    }),
    ApiServiceUnavailableResponse({
      description: "Seat availability is temporarily unavailable (SERVICE_UNAVAILABLE).",
    }),
  );
}
