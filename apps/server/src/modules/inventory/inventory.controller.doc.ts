import { applyDecorators } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
} from "@nestjs/swagger";
import { responseRef } from "@/core/swagger/response-schemas";

export function GetEventInventoryDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Get event inventory",
      description:
        "Return section-level ticket inventory for an event. Cancelled, postponed, not-on-sale, or ended events return sections marked not_available. Published in-window events return real availability derived from EventSeat records and active Redis holds. Availability is informational; hold/purchase APIs are authoritative.",
    }),
    ApiOkResponse({
      content: { "application/json": { schema: responseRef("EventInventory") } },
    }),
    ApiBadRequestResponse({
      description: "Invalid event id (INVALID_EVENT_ID).",
    }),
    ApiNotFoundResponse({
      description: "Event does not exist or is not published (EVENT_NOT_FOUND).",
    }),
    ApiServiceUnavailableResponse({
      description: "Seat availability is temporarily unavailable (SERVICE_UNAVAILABLE).",
    }),
  );
}
