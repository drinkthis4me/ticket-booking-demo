"use client";

import { useState } from "react";
import type { EventListResponse, EventSummaryDto } from "@ticket-booking/types";
import { Button } from "@ticket-booking/ui/components/button";

import { EventCards } from "@/features/event/event-cards";
import { EventRows } from "@/features/event/event-rows";

import { buildBrowseHref, clearBrowseFilters, setPageMarkerInCurrentUrl } from "../lib/browse-url";
import type { BrowseQuery } from "../lib/browse-query";
import { BROWSE_PAGE_SIZE } from "../lib/constants";
import { useBrowseNavigation } from "../lib/browse-navigation";
import { useEventView } from "../lib/event-view-store";
import { loadMoreEvents } from "../lib/load-more-events";

import { EventListEmpty } from "./event-list-empty";
import { EventListError } from "./event-list-error";
import { EventListSkeleton } from "./event-list-skeleton";

type EventListStatus = "ready" | "error" | "unavailable";

interface EventListProps {
  query: BrowseQuery;
  initialEvents: EventSummaryDto[];
  pagination: EventListResponse["pagination"];
  nowIso: string;
  status: EventListStatus;
}

export function EventList({ query, initialEvents, pagination, nowIso, status }: EventListProps) {
  const { navigationPending } = useBrowseNavigation();
  const view = useEventView();
  const [events, setEvents] = useState(initialEvents);
  const [loadedPage, setLoadedPage] = useState(pagination.page);
  const [appending, setAppending] = useState(false);
  const [appendError, setAppendError] = useState<string | undefined>();

  const busy = navigationPending || appending;
  const canLoadMore = status === "ready" && loadedPage < pagination.totalPages;

  async function handleShowMore() {
    if (appending || !canLoadMore) return;

    setAppending(true);
    setAppendError(undefined);

    try {
      const result = await loadMoreEvents(query, loadedPage + 1);

      if (result.status === "ready") {
        setEvents((current) => {
          const seen = new Set(current.map((event) => event.id));
          const additions = result.data.events.filter((event) => !seen.has(event.id));

          return [...current, ...additions];
        });
        setLoadedPage(result.data.pagination.page);
        setPageMarkerInCurrentUrl(result.data.pagination.page);
      } else if (result.status === "unavailable") {
        setAppendError("Events are temporarily unavailable. Try again.");
      } else {
        setAppendError("We couldn't load more events. Try again.");
      }
    } catch {
      setAppendError("We couldn't load more events. Try again.");
    } finally {
      setAppending(false);
    }
  }

  return (
    <section
      data-slot="event-list"
      data-view={view}
      aria-busy={busy}
      className="min-w-0"
      aria-label="Events"
    >
      {status !== "ready" ? (
        <EventListError />
      ) : events.length === 0 ? (
        <EventListEmpty allEventsHerf={buildBrowseHref(query, clearBrowseFilters(query))} />
      ) : view === "list" ? (
        <EventRows events={events} />
      ) : (
        <EventCards events={events} now={new Date(nowIso)} />
      )}

      {busy ? <EventListSkeleton count={BROWSE_PAGE_SIZE} /> : null}

      {appendError ? (
        <EventListError message={appendError} compact onRetry={handleShowMore} />
      ) : null}

      {status === "ready" && canLoadMore ? (
        <div className="mt-8 flex justify-center">
          <Button
            type="button"
            variant="secondary"
            size="lg"
            onClick={handleShowMore}
            disabled={busy}
            loading={appending}
          >
            Show {BROWSE_PAGE_SIZE} more
          </Button>
        </div>
      ) : null}
    </section>
  );
}
