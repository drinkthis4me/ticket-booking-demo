import { problemDetailsSchema, type ProblemDetails } from "@ticket-booking/types";
import { FetchError } from "ofetch";

/**
 * Extracts an RFC 9457 Problem Details payload from an ofetch error.
 * Returns undefined when the error is not a fetch error or the body is not a
 * recognized problem response (backward compatible with non-problem bodies).
 */
export function getProblemDetails(error: unknown): ProblemDetails | undefined {
  if (!(error instanceof FetchError)) return undefined;

  const data = error.data ?? error.response?._data;
  const parsed = problemDetailsSchema.safeParse(data);

  return parsed.success ? parsed.data : undefined;
}

export function getProblemCode(error: unknown): string | undefined {
  return getProblemDetails(error)?.code;
}

export function getProblemStatus(error: unknown): number | undefined {
  if (!(error instanceof FetchError)) return undefined;

  return getProblemDetails(error)?.status ?? error.statusCode ?? error.status;
}
