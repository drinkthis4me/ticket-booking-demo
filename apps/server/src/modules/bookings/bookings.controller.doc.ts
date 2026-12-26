import { applyDecorators } from "@nestjs/common";
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiServiceUnavailableResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { responseRef } from "@/core/swagger/response-schemas";

export function PurchaseHoldDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Purchase held seats",
      description:
        "Purchases an active hold owned by the authenticated user. Idempotent for an already-consumed hold with an existing booking.",
    }),
    ApiCreatedResponse({
      description: "Booking created (or existing booking returned for an idempotent replay).",
      content: { "application/json": { schema: responseRef("PurchaseResponse") } },
    }),
    ApiUnauthorizedResponse({ description: "Not authenticated." }),
    ApiNotFoundResponse({ description: "Hold not found or not owned (HOLD_NOT_FOUND)." }),
    ApiConflictResponse({
      description:
        "Hold expired/released/not purchasable, or seats/locks unavailable (HOLD_NOT_PURCHASABLE / SEAT_NOT_AVAILABLE).",
    }),
    ApiServiceUnavailableResponse({
      description:
        "Redis or database unavailable before purchase can be safely completed (HOLD_SERVICE_UNAVAILABLE / SERVICE_UNAVAILABLE).",
    }),
  );
}

export function ListBookingsDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "List bookings",
      description: "Returns paginated bookings for the authenticated user.",
    }),
    ApiQuery({
      name: "page",
      required: false,
      schema: { type: "integer", minimum: 1, default: 1 },
    }),
    ApiQuery({
      name: "pageSize",
      required: false,
      schema: { type: "integer", minimum: 1, maximum: 50, default: 10 },
    }),
    ApiOkResponse({
      content: { "application/json": { schema: responseRef("BookingList") } },
    }),
    ApiUnauthorizedResponse({ description: "Not authenticated." }),
  );
}

export function GetBookingDetailDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Get booking details",
      description: "Returns booking details, seats, and tickets for the authenticated owner.",
    }),
    ApiOkResponse({
      content: { "application/json": { schema: responseRef("BookingDetail") } },
    }),
    ApiUnauthorizedResponse({ description: "Not authenticated." }),
    ApiNotFoundResponse({ description: "Booking not found or not owned (BOOKING_NOT_FOUND)." }),
  );
}
