"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { BookingListDto, BookingListItemDto } from "@ticket-booking/types";
import { Button } from "@ticket-booking/ui/components/button";
import { routes } from "@/lib/routes";
import { getBookings } from "../lib/booking-client";
import { BookingRow } from "./booking-row";

type TabKey = "upcoming" | "past";

interface TicketsPageProps {
  initialBookings: BookingListDto | null;
  initialError: string | null;
}

function sortUpcomingFirst(items: BookingListItemDto[]) {
  return [...items].sort((a, b) => {
    const aTime = new Date(a.event.startsAt).getTime();
    const bTime = new Date(b.event.startsAt).getTime();
    return aTime - bTime;
  });
}

export function TicketsPage({ initialBookings, initialError }: TicketsPageProps) {
  const [tab, setTab] = useState<TabKey>("upcoming");
  const [items, setItems] = useState<BookingListItemDto[]>(initialBookings?.items ?? []);
  const [page, setPage] = useState(initialBookings?.pagination.page ?? 1);
  const [totalPages, setTotalPages] = useState(initialBookings?.pagination.totalPages ?? 0);
  const [totalItems, setTotalItems] = useState(initialBookings?.pagination.totalItems ?? 0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const upcomingItems = useMemo(() => sortUpcomingFirst(items), [items]);
  const hasMore = page < totalPages;

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setError(null);
    try {
      const nextPage = page + 1;
      const result = await getBookings({ page: nextPage, pageSize: 10 });
      setItems((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const merged = [...prev];
        for (const item of result.items) {
          if (!seen.has(item.id)) merged.push(item);
        }
        return merged;
      });
      setPage(result.pagination.page);
      setTotalPages(result.pagination.totalPages);
      setTotalItems(result.pagination.totalItems);
    } catch {
      setError("We couldn’t load more tickets. Try again.");
    } finally {
      setLoadingMore(false);
    }
  }

  async function retry() {
    setError(null);
    setLoadingMore(false);
    try {
      const result = await getBookings({ page: 1, pageSize: 10 });
      setItems(result.items);
      setPage(result.pagination.page);
      setTotalPages(result.pagination.totalPages);
      setTotalItems(result.pagination.totalItems);
    } catch {
      setError("We couldn’t load your tickets. Try again.");
    }
  }

  const upcomingCount = totalItems;
  const pastCount = 0;

  return (
    <main className="bg-paper min-h-screen" data-slot="tickets-page">
      <div className="page-container py-8 md:py-12">
        <h1 className="type-display-2 text-brand-ink">My tickets</h1>

        <div
          className="border-ash mt-6 flex gap-6 border-b"
          role="tablist"
          aria-label="Ticket lists"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "upcoming"}
            className={`type-small -mb-px border-b-2 pb-3 font-medium ${
              tab === "upcoming"
                ? "border-brand-ink text-brand-ink"
                : "text-slate border-transparent"
            }`}
            onClick={() => setTab("upcoming")}
          >
            Upcoming <span className="text-slate tabular">({upcomingCount})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "past"}
            className={`type-small -mb-px border-b-2 pb-3 font-medium ${
              tab === "past" ? "border-brand-ink text-brand-ink" : "text-slate border-transparent"
            }`}
            onClick={() => setTab("past")}
          >
            Past <span className="text-slate tabular">({pastCount})</span>
          </button>
        </div>

        {error && items.length === 0 ? (
          <div className="mt-8 max-w-2xl">
            <p className="type-caption text-signal">Something went wrong</p>
            <p className="type-display-3 text-brand-ink mt-3">We couldn’t load your tickets.</p>
            <p className="type-body text-slate mt-3 max-w-[52ch]">
              Check your connection and try again.
            </p>
            <div className="mt-6">
              <Button type="button" onClick={() => void retry()}>
                Try again
              </Button>
            </div>
          </div>
        ) : tab === "past" ? (
          <div className="mt-8 max-w-2xl">
            <p className="type-display-3 text-brand-ink">No past tickets.</p>
            <p className="type-body text-slate mt-3 max-w-[52ch]">
              Tickets from past shows will collect here.
            </p>
          </div>
        ) : upcomingItems.length === 0 ? (
          <div className="mt-8 max-w-2xl">
            <p className="type-display-3 text-brand-ink">No tickets yet.</p>
            <p className="type-body text-slate mt-3 max-w-[52ch]">
              When you book, they’ll appear here.
            </p>
            <div className="mt-6">
              <Button asChild>
                <Link href={routes.events}>Browse events</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-0">
            <ul aria-label="Upcoming bookings">
              {upcomingItems.map((booking) => (
                <li key={booking.id} className="border-ash border-t">
                  <BookingRow booking={booking} />
                </li>
              ))}
            </ul>
            <div className="border-ash border-t" />

            {error && (
              <p className="type-small text-signal mt-4" role="alert">
                {error}
              </p>
            )}

            {hasMore && (
              <div className="mt-6">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => void loadMore()}
                  disabled={loadingMore}
                  aria-busy={loadingMore}
                >
                  {loadingMore ? "Loading…" : "Show 10 more"}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
