import type { EventListResponse, EventSummaryDto } from "@ticket-booking/types";

import type { BrowseQuery } from "@/features/event-list/lib/browse-query";
import { BROWSE_PAGE_SIZE } from "@/features/event-list/lib/constants";

import { featuredEvent } from "./catalog";

/** Deterministic browse fixtures. No clock or random values. */

export const browseQuery: BrowseQuery = {
  sort: "upcoming",
  page: 1,
  pageSize: BROWSE_PAGE_SIZE,
};

export const browseNowIso = "2027-03-01T12:00:00.000Z";

export function makeBrowseEvent(id: string, title = `Event ${id}`): EventSummaryDto {
  return {
    ...featuredEvent,
    id,
    slug: `event-${id}`,
    title,
    venue: { ...featuredEvent.venue, city: "Norfolk, VA" },
  };
}

export function makeBrowsePagination(
  overrides: Partial<EventListResponse["pagination"]> = {},
): EventListResponse["pagination"] {
  return {
    page: 1,
    pageSize: BROWSE_PAGE_SIZE,
    totalItems: 2,
    totalPages: 2,
    ...overrides,
  };
}
