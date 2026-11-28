import type { EventListResponse } from "@ticket-booking/types";

import { loadCurrentDate } from "@/lib/date/current-date-loader";

import { BrowseEventsClient } from "./browse-events-client";
import { SearchSummary } from "./components/search-summary";
import { normalizeBrowseSearchParams, type RawBrowseSearchParams } from "./lib/browse-query";
import { BROWSE_PAGE_SIZE } from "./lib/constants";
import { searchEvents } from "./lib/search-events";

interface BrowseEventsProps {
  searchParams: Promise<RawBrowseSearchParams>;
}

const EMPTY_PAGINATION: EventListResponse["pagination"] = {
  page: 1,
  pageSize: BROWSE_PAGE_SIZE,
  totalItems: 0,
  totalPages: 0,
};

export async function BrowseEvents({ searchParams }: BrowseEventsProps) {
  const query = normalizeBrowseSearchParams(await searchParams);
  const [result, now] = await Promise.all([searchEvents(query), loadCurrentDate()]);

  const events = result.status === "ready" ? result.data.events : [];
  const pagination = result.status === "ready" ? result.data.pagination : EMPTY_PAGINATION;
  const nowIso = now.toISOString();

  return (
    <BrowseEventsClient
      query={query}
      initialEvents={events}
      pagination={pagination}
      nowIso={nowIso}
      status={result.status}
      summary={<SearchSummary query={query} pagination={pagination} />}
    />
  );
}
