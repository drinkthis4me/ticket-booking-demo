"use client";

import { useCallback, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { EventListResponse, EventSummaryDto } from "@ticket-booking/types";

import { BrowseUrlSync } from "./components/browse-url-sync";
import { EventFilters } from "./components/event-filters";
import { EventList } from "./components/event-list";
import { ListViewToggle } from "./components/list-view-toggle";
import { SearchField } from "./components/search-field";
import { SortControls } from "./components/sort-controls";
import { buildBrowseHref, type BrowseQueryChanges } from "./lib/browse-url";
import type { BrowseQuery } from "./lib/browse-query";
import { browseQueryKey } from "./lib/browse-query";

type BrowseStatus = "ready" | "error" | "unavailable";

interface BrowseEventsClientProps {
  query: BrowseQuery;
  initialEvents: EventSummaryDto[];
  pagination: EventListResponse["pagination"];
  nowIso: string;
  status: BrowseStatus;
  summary: ReactNode;
}

export function BrowseEventsClient({
  query,
  initialEvents,
  pagination,
  nowIso,
  status,
  summary,
}: BrowseEventsClientProps) {
  const router = useRouter();
  const [navigationPending, startTransition] = useTransition();

  const changeQuery = useCallback(
    (changes: BrowseQueryChanges) => {
      const href = buildBrowseHref(query, changes);

      startTransition(() => {
        router.push(href);
      });
    },
    [query, router],
  );

  return (
    <div data-slot="browse-events" className="mx-auto max-w-7xl px-4 py-8 md:px-8">
      <BrowseUrlSync />
      {summary}

      <SearchField initialValue={query.search} onSearch={(search) => changeQuery({ search })} />

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div className="w-full md:hidden">
          <EventFilters query={query} onChange={changeQuery} />
        </div>
        <SortControls value={query.sort} onChange={(sort) => changeQuery({ sort })} />
        <ListViewToggle />
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-12">
        <div className="hidden md:block">
          <EventFilters query={query} onChange={changeQuery} />
        </div>

        <EventList
          key={browseQueryKey(query)}
          query={query}
          initialEvents={initialEvents}
          pagination={pagination}
          nowIso={nowIso}
          status={status}
          navigationPending={navigationPending}
        />
      </div>
    </div>
  );
}
