import { applyDecorators } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
} from "@nestjs/swagger";
import { responseRef } from "@/core/swagger/response-schemas";

export function CreateHoldDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Create a seat hold",
      description:
        "Creates a temporary all-or-nothing hold for the requested event seats. Requires authentication. Reuses an existing hold for the same user and idempotency key when the request payload matches.",
    }),
    ApiCreatedResponse({
      description: "Hold created (or idempotently returned).",
      content: { "application/json": { schema: responseRef("HoldDetail") } },
    }),
    ApiBadRequestResponse({
      description: "Invalid hold request (INVALID_HOLD_REQUEST / VALIDATION_FAILED).",
    }),
    ApiNotFoundResponse({
      description: "Event does not exist or is not public (EVENT_NOT_FOUND).",
    }),
    ApiConflictResponse({
      description:
        "Hold could not be created (SEAT_NOT_AVAILABLE, IDEMPOTENCY_KEY_REUSED, HOLD_REQUEST_IN_PROGRESS, or sales/event state conflicts such as SALES_NOT_STARTED/SALES_ENDED/EVENT_CANCELLED/SALES_POSTPONED).",
    }),
    ApiServiceUnavailableResponse({
      description: "Hold service temporarily unavailable (HOLD_SERVICE_UNAVAILABLE).",
    }),
  );
}

export function GetHoldDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Get hold details",
      description:
        "Returns hold details for the authenticated owner. Read-only: computes effective validity (including expiration/lock ownership) without mutating hold state.",
    }),
    ApiOkResponse({
      content: { "application/json": { schema: responseRef("HoldDetail") } },
    }),
    ApiNotFoundResponse({
      description: "Hold not found (HOLD_NOT_FOUND).",
    }),
    ApiServiceUnavailableResponse({
      description: "Hold service temporarily unavailable (HOLD_SERVICE_UNAVAILABLE).",
    }),
  );
}

export function ReleaseHoldDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Release a seat hold",
      description:
        "Releases an active hold owned by the authenticated user. Releasing an already released hold is idempotent.",
    }),
    ApiNoContentResponse({
      description: "Hold released (or already released).",
    }),
    ApiNotFoundResponse({
      description: "Hold not found (HOLD_NOT_FOUND).",
    }),
    ApiConflictResponse({
      description: "Hold cannot be released in its current state (HOLD_NOT_RELEASABLE).",
    }),
    ApiServiceUnavailableResponse({
      description: "Hold service temporarily unavailable (HOLD_SERVICE_UNAVAILABLE).",
    }),
  );
}
