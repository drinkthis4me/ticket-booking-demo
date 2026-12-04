import type { ReactElement } from "react";

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { EventListResponse } from "@ticket-booking/types";

import type { BrowseQuery } from "@/features/event-list/lib/browse-query";
import { browseQuery, makeBrowseEvent, makeBrowsePagination } from "@/test/fixtures/browse";

const { loadCurrentDateMock, searchEventsMock } = vi.hoisted(() => ({
  loadCurrentDateMock: vi.fn(),
  searchEventsMock: vi.fn(),
}));

vi.mock("@/lib/date/current-date-loader", () => ({ loadCurrentDate: loadCurrentDateMock }));
vi.mock("./lib/search-events", () => ({ searchEvents: searchEventsMock }));

import { BrowseResultsIsland } from "./components/browse-results-island";
import { BrowseSummaryIsland } from "./components/browse-summary-island";

interface SummaryProps {
  query: BrowseQuery;
  pagination: EventListResponse["pagination"];
}

interface ResultsProps {
  query: BrowseQuery;
  initialEvents: unknown[];
  pagination: EventListResponse["pagination"];
  nowIso: string;
  status: string;
}

const query: BrowseQuery = { ...browseQuery, category: "concerts", page: 1, pageSize: 20 };

const readyResult = {
  status: "ready" as const,
  data: {
    events: [makeBrowseEvent("event-1"), makeBrowseEvent("event-2")],
    pagination: makeBrowsePagination({ page: 1, pageSize: 20, totalItems: 40, totalPages: 2 }),
  },
};

const CACHED_NOW = new Date("2026-11-29T12:34:56.000Z");

describe("BrowseSummaryIsland", () => {
  beforeEach(() => {
    searchEventsMock.mockReset();
  });

  it("uses search result pagination", async () => {
    searchEventsMock.mockResolvedValue(readyResult);

    const element = (await BrowseSummaryIsland({ query })) as ReactElement<SummaryProps>;

    expect(searchEventsMock).toHaveBeenCalledTimes(1);
    expect(searchEventsMock).toHaveBeenCalledWith(query);
    expect(element.props.query).toBe(query);
    expect(element.props.pagination).toEqual(readyResult.data.pagination);
  });

  it("falls back to empty pagination on error", async () => {
    searchEventsMock.mockResolvedValue({ status: "error", message: "bad payload" });

    const element = (await BrowseSummaryIsland({ query })) as ReactElement<SummaryProps>;

    expect(searchEventsMock).toHaveBeenCalledWith(query);
    expect(element.props.pagination).toEqual({
      page: 1,
      pageSize: query.pageSize,
      totalItems: 0,
      totalPages: 0,
    });
  });
});

describe("BrowseResultsIsland", () => {
  beforeEach(() => {
    searchEventsMock.mockReset();
    loadCurrentDateMock.mockReset();
    loadCurrentDateMock.mockResolvedValue(CACHED_NOW);
  });

  it("passes events, pagination, status, and nowIso from loaders", async () => {
    searchEventsMock.mockResolvedValue(readyResult);

    const element = (await BrowseResultsIsland({ query })) as ReactElement<ResultsProps>;

    expect(searchEventsMock).toHaveBeenCalledTimes(1);
    expect(searchEventsMock).toHaveBeenCalledWith(query);
    expect(loadCurrentDateMock).toHaveBeenCalledTimes(1);
    expect(loadCurrentDateMock).toHaveBeenCalledWith();
    expect(element.props).toMatchObject({
      query,
      initialEvents: readyResult.data.events,
      pagination: readyResult.data.pagination,
      status: "ready",
      nowIso: CACHED_NOW.toISOString(),
    });
    expect(Object.keys(element.props).sort()).toEqual([
      "initialEvents",
      "nowIso",
      "pagination",
      "query",
      "status",
    ]);
  });

  it("uses empty pagination on error and preserves status", async () => {
    searchEventsMock.mockResolvedValue({ status: "unavailable", message: "down" });

    const element = (await BrowseResultsIsland({ query })) as ReactElement<ResultsProps>;

    expect(element.props.initialEvents).toEqual([]);
    expect(element.props.pagination).toEqual({
      page: 1,
      pageSize: query.pageSize,
      totalItems: 0,
      totalPages: 0,
    });
    expect(element.props.status).toBe("unavailable");
    expect(element.props.nowIso).toBe(CACHED_NOW.toISOString());
  });
});
