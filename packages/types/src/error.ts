import { z } from "zod";
import { isoDatetimeSchema } from "./utils";
import { ConstValue } from "./utils/constant-value";

export const INTERNAL_ERROR_CODE = {
  // Generic
  BAD_REQUEST: "BAD_REQUEST",
  VALIDATION_FAILED: "VALIDATION_FAILED",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  TOO_MANY_REQUESTS: "TOO_MANY_REQUESTS",
  INTERNAL_SERVER_ERROR: "INTERNAL_SERVER_ERROR",
  SERVICE_UNAVAILABLE: "SERVICE_UNAVAILABLE",

  // Auth
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  INVALID_CURRENT_PASSWORD: "INVALID_CURRENT_PASSWORD",
  INVALID_OR_EXPIRED_VERIFICATION_LINK: "INVALID_OR_EXPIRED_VERIFICATION_LINK",
  INVALID_OR_EXPIRED_RESET_LINK: "INVALID_OR_EXPIRED_RESET_LINK",
  SESSION_NOT_FOUND: "SESSION_NOT_FOUND",

  // Events / seat map
  EVENT_NOT_FOUND: "EVENT_NOT_FOUND",
  INVALID_EVENT_ID: "INVALID_EVENT_ID",
  EVENT_CANCELLED: "EVENT_CANCELLED",
  SALES_NOT_STARTED: "SALES_NOT_STARTED",
  SALES_POSTPONED: "SALES_POSTPONED",
  SALES_ENDED: "SALES_ENDED",
  SEAT_MAP_NOT_CONFIGURED: "SEAT_MAP_NOT_CONFIGURED",

  // Seat holds
  INVALID_HOLD_REQUEST: "INVALID_HOLD_REQUEST",
  SEAT_NOT_AVAILABLE: "SEAT_NOT_AVAILABLE",
  IDEMPOTENCY_KEY_REUSED: "IDEMPOTENCY_KEY_REUSED",
  HOLD_SERVICE_UNAVAILABLE: "HOLD_SERVICE_UNAVAILABLE",
  HOLD_REQUEST_IN_PROGRESS: "HOLD_REQUEST_IN_PROGRESS",
  HOLD_NOT_FOUND: "HOLD_NOT_FOUND",
  HOLD_NOT_RELEASABLE: "HOLD_NOT_RELEASABLE",

  // Bookings
  HOLD_NOT_PURCHASABLE: "HOLD_NOT_PURCHASABLE",
  BOOKING_NOT_FOUND: "BOOKING_NOT_FOUND",
} as const;

export type InternalErrorCode = ConstValue<typeof INTERNAL_ERROR_CODE>;

export const PROBLEM_TYPE_ABOUT_BLANK = "about:blank";

export const HTTP_STATUS_TITLE: Record<number, string> = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  409: "Conflict",
  422: "Unprocessable Content",
  429: "Too Many Requests",
  500: "Internal Server Error",
  503: "Service Unavailable",
};

export interface ProblemFieldError {
  detail: string;
  pointer: string;
  code?: string;
}

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  code: string;
  timestamp: string;
  traceId?: string;
  errors?: ProblemFieldError[];
}

export const problemFieldErrorSchema: z.ZodType<ProblemFieldError> = z.object({
  detail: z.string().describe("Human-readable explanation for this field failure"),
  pointer: z
    .string()
    .describe(
      'JSON Pointer (RFC 6901) to the invalid property, e.g. "/password" or "/address/zipCode"',
    ),
  code: z.string().optional().describe("Optional machine-readable issue code"),
});

export const problemDetailsSchema: z.ZodType<ProblemDetails> = z.object({
  // Standard RFC 9457 members
  type: z
    .string()
    .default(PROBLEM_TYPE_ABOUT_BLANK)
    .describe("URI reference identifying the problem type"),
  title: z.string().describe("Short, human-readable summary of the problem type"),
  status: z.int().min(100).max(599).describe("HTTP status code"),
  detail: z.string().optional().describe("Human-readable explanation specific to this occurrence"),
  instance: z
    .string()
    .optional()
    .describe("URI reference identifying the specific occurrence (e.g. API path)"),

  // Custom extension members
  code: z.string().describe("Internal machine-readable error code"),
  timestamp: isoDatetimeSchema,
  traceId: z.string().optional(),
  errors: z
    .array(problemFieldErrorSchema)
    .optional()
    .describe("Field-level validation errors using JSON Pointers"),
});
