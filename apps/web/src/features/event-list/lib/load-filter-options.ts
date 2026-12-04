import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { apiRequest } from "@/lib/api/http";
import { eventFiltersSchema, type EventFiltersDto } from "@ticket-booking/types";

export type FilterOptionsResult =
  | { status: "ready"; data: EventFiltersDto }
  | { status: "error"; message: string };

export async function loadFilterOptions(): Promise<FilterOptionsResult> {
  "use cache";

  try {
    cacheLife("weeks");
    cacheTag("event-filters");

    const response = await apiRequest<EventFiltersDto>("/events/filters");

    const parsedResponse = eventFiltersSchema.safeParse(response);

    if (!parsedResponse.success) {
      return { status: "error", message: "Unexpected response from server." };
    }

    return { status: "ready", data: parsedResponse.data };
  } catch {
    cacheLife("seconds");

    console.error("[loadFilterOptions] Failed to fetch filter options");

    return { status: "error", message: "Failed to fetch filter options." };
  }
}
