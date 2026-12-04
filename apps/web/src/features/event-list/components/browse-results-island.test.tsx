import type { ReactElement } from "react";

import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  browseNowIso,
  browseQuery,
  makeBrowseEvent,
  makeBrowsePagination,
} from "@/test/fixtures/browse";

const { searchEventsMock, loadCurrentDateMock } = vi.hoisted(() => ({
  searchEventsMock: vi.fn(),
  loadCurrentDateMock: vi.fn(),
}));

vi.mock("../lib/search-events", () => ({ searchEvents: searchEventsMock }));
vi.mock("@/lib/date/current-date-loader", () => ({ loadCurrentDate: loadCurrentDateMock }));

import { browseQueryKey } from "../lib/browse-query";
import { BrowseResultsIsland } from "./browse-results-island";
import { EventList } from "./event-list";

interface EventListProps {
  query: unknown;
  initialEvents: unknown[];
  pagination: unknown;
  nowIso: string;
  status: string;
}

describe("BrowseResultsIsland", () => {
  beforeEach(() => {
    searchEventsMock.mockReset();
    loadCurrentDateMock.mockReset();
  });

  it("keys EventList by the browse query so results reset on query change", async () => {
    const events = [makeBrowseEvent("1")];
    const pagination = makeBrowsePagination({ totalItems: 1, totalPages: 1 });
    searchEventsMock.mockResolvedValue({ status: "ready", data: { events, pagination } });
    loadCurrentDateMock.mockResolvedValue(new Date(browseNowIso));

    const element = (await BrowseResultsIsland({
      query: browseQuery,
    })) as ReactElement<EventListProps>;

    expect(searchEventsMock).toHaveBeenCalledWith(browseQuery);
    expect(loadCurrentDateMock).toHaveBeenCalledTimes(1);
    expect(element.type).toBe(EventList);
    expect(element.key).toBe(browseQueryKey(browseQuery));
    expect(element.props.query).toBe(browseQuery);
    expect(element.props.initialEvents).toEqual(events);
    expect(element.props.pagination).toEqual(pagination);
    expect(element.props.nowIso).toBe(browseNowIso);
    expect(element.props.status).toBe("ready");
  });

  it("keeps the query key and falls back to empty results when search fails", async () => {
    searchEventsMock.mockResolvedValue({ status: "error", message: "boom" });
    loadCurrentDateMock.mockResolvedValue(new Date(browseNowIso));

    const element = (await BrowseResultsIsland({
      query: browseQuery,
    })) as ReactElement<EventListProps>;

    expect(element.key).toBe(browseQueryKey(browseQuery));
    expect(element.props.initialEvents).toEqual([]);
    expect(element.props.pagination).toEqual({
      page: 1,
      pageSize: browseQuery.pageSize,
      totalItems: 0,
      totalPages: 0,
    });
    expect(element.props.status).toBe("error");
  });
});
