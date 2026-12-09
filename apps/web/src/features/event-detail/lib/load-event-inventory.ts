import "server-only";

import { cache } from "react";
import { eventInventorySchema, type EventInventoryDto } from "@ticket-booking/types";
import { FetchError } from "ofetch";

import { apiRequest } from "@/lib/api/http";

export type EventInventoryResult =
  | { status: "ready"; data: EventInventoryDto }
  | { status: "not_found" }
  | { status: "error"; message: string };

function isNotFound(err: unknown): boolean {
  return err instanceof FetchError && err.response?.status === 404;
}

/**
 * Per-request inventory read. Not cached.
 */
export const loadEventInventory = cache(async (id: string): Promise<EventInventoryResult> => {
  try {
    const response = await apiRequest<EventInventoryDto>(`/events/${id}/inventory`, {
      cache: "no-store",
    });

    const parsedResponse = eventInventorySchema.safeParse(response);

    if (!parsedResponse.success) {
      return { status: "error", message: "Unexpected response from server." };
    }

    return { status: "ready", data: parsedResponse.data };
  } catch (err) {
    if (isNotFound(err)) {
      return { status: "not_found" };
    }

    return { status: "error", message: "Failed to fetch event inventory." };
  }
});
