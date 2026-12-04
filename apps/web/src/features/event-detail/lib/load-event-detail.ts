import "server-only";

import { eventDetailSchema, type EventDetailDto } from "@ticket-booking/types";
import { cacheLife, cacheTag } from "next/cache";
import { FetchError } from "ofetch";

import { apiRequest } from "@/lib/api/http";

export type EventDetailResult =
  | { status: "ready"; data: EventDetailDto }
  | { status: "not_found" }
  | { status: "error"; message: string };

function isNotFound(err: unknown): boolean {
  return err instanceof FetchError && err.response?.status === 404;
}

/**
 * Cached event detail read. Successful DTOs are cached for hours and tagged
 * per event so they can be invalidated later. A missing event is a short-lived
 * result; server failures and invalid payloads rethrow for the route error
 * boundary and are never joined to the long-lived cache entry.
 */
export async function loadEventDetail(id: string): Promise<EventDetailResult> {
  "use cache";

  try {
    cacheLife("hours");
    cacheTag(`event:${id}`);

    const response = await apiRequest<EventDetailDto>(`/events/${id}`);

    const parsedResponse = eventDetailSchema.safeParse(response);

    if (!parsedResponse.success) {
      return { status: "error", message: "Unexpected return from server." };
    }

    return { status: "ready", data: parsedResponse.data };
  } catch (err) {
    if (!isNotFound(err)) {
      throw err;
    }

    cacheLife("seconds");

    return { status: "not_found" };
  }
}
