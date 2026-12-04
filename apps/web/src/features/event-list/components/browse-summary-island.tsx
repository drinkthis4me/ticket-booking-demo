import type { EventListResponse } from "@ticket-booking/types";

import type { BrowseQuery } from "../lib/browse-query";
import { searchEvents } from "../lib/search-events";
import { SearchSummary } from "./search-summary";

interface BrowseSummaryIslandProps {
  query: BrowseQuery;
}

export async function BrowseSummaryIsland({ query }: BrowseSummaryIslandProps) {
  const result = await searchEvents(query);
  const pagination: EventListResponse["pagination"] =
    result.status === "ready"
      ? result.data.pagination
      : { page: 1, pageSize: query.pageSize, totalItems: 0, totalPages: 0 };

  return <SearchSummary query={query} pagination={pagination} />;
}
