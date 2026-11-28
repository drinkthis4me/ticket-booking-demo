"use server";

import { eventListQuerySchema, type EventListQueryDto } from "@ticket-booking/types";

import { BROWSE_PAGE_SIZE } from "./constants";
import { searchEvents } from "./search-events";

/**
 * Client-callable Server Action for append-only pagination. It never accepts a
 * page size or filter set from the browser beyond the already-normalized query.
 */
export async function loadMoreEvents(query: EventListQueryDto, page: number) {
  const parsedQuery = eventListQuerySchema.safeParse(query);

  if (!parsedQuery.success || !Number.isInteger(page) || page < 2) {
    return { status: "error" as const, message: "Invalid pagination request." };
  }

  return searchEvents({
    ...parsedQuery.data,
    page,
    pageSize: BROWSE_PAGE_SIZE,
  });
}
