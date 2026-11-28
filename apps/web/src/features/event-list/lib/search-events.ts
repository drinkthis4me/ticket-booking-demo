import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { FetchError } from "ofetch";
import {
  eventListQuerySchema,
  eventListResponseSchema,
  type EventListQueryDto,
  type EventListResponse,
} from "@ticket-booking/types";

import { apiRequest } from "@/lib/api/http";

export type SearchEventResult =
  | { status: "ready"; data: EventListResponse }
  | { status: "error"; message: string }
  | { status: "unavailable"; message: string };

function isFetchFailure(err: unknown): boolean {
  if (!(err instanceof FetchError)) return false;

  const status = err.response?.status;

  return status === undefined || status >= 500;
}

/** Cached page-1 browse read used by the route and by the append action. */
export async function searchEvents(searchParams: EventListQueryDto): Promise<SearchEventResult> {
  "use cache";

  const parsedSearchParams = eventListQuerySchema.safeParse(searchParams);

  if (!parsedSearchParams.success) {
    return { status: "error", message: "Invalid search params." };
  }

  try {
    cacheLife("minutes");
    cacheTag("events-search");

    const response = await apiRequest<EventListResponse>("/events", {
      query: parsedSearchParams.data,
    });
    const parsedResponse = eventListResponseSchema.safeParse(response);

    if (!parsedResponse.success) {
      return { status: "error", message: "Unexpected response from server." };
    }

    return { status: "ready", data: parsedResponse.data };
  } catch (err) {
    if (!isFetchFailure(err)) throw err;

    console.error("[searchEvents] Failed to search events.");
    cacheLife("seconds");

    return {
      status: "unavailable",
      message: "Event searching is temporarily unavailable.",
    };
  }
}
