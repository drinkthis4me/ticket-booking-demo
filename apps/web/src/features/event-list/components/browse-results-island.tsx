import type { EventListResponse } from "@ticket-booking/types";

import { loadCurrentDate } from "@/lib/date/current-date-loader";

import type { BrowseQuery } from "../lib/browse-query";
import { browseQueryKey } from "../lib/browse-query";
import { searchEvents } from "../lib/search-events";
import { EventList } from "./event-list";

interface BrowseResultsIslandProps {
  query: BrowseQuery;
}

const EMPTY_PAGINATION = (pageSize: number): EventListResponse["pagination"] => ({
  page: 1,
  pageSize,
  totalItems: 0,
  totalPages: 0,
});

export async function BrowseResultsIsland({ query }: BrowseResultsIslandProps) {
  const [result, now] = await Promise.all([searchEvents(query), loadCurrentDate()]);

  const events = result.status === "ready" ? result.data.events : [];
  const pagination =
    result.status === "ready" ? result.data.pagination : EMPTY_PAGINATION(query.pageSize);
  const nowIso = now.toISOString();

  return (
    <EventList
      key={browseQueryKey(query)}
      query={query}
      initialEvents={events}
      pagination={pagination}
      nowIso={nowIso}
      status={result.status}
    />
  );
}
