import type { ReactElement } from "react";

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { BrowseQuery } from "@/features/event-list/lib/browse-query";
import { makeBrowseEvent } from "@/test/fixtures/browse";

const { loadCurrentDateMock, searchEventsMock } = vi.hoisted(() => ({
  loadCurrentDateMock: vi.fn(),
  searchEventsMock: vi.fn(),
}));

vi.mock("@/lib/date/current-date-loader", () => ({ loadCurrentDate: loadCurrentDateMock }));
vi.mock("./lib/search-events", () => ({ searchEvents: searchEventsMock }));

import { BrowseEvents } from "./browse-events";

interface ClientProps {
  query: BrowseQuery;
  initialEvents: unknown[];
  pagination: { page: number; pageSize: number; totalItems: number; totalPages: number };
  nowIso: string;
  status: string;
  summary: unknown;
}

function makeEventInCity(city: string, index: number) {
  const event = makeBrowseEvent(`event-${index}`);

  return { ...event, venue: { ...event.venue, city } };
}

const readyResult = {
  status: "ready" as const,
  data: {
    events: [makeEventInCity("Norfolk, VA", 1), makeEventInCity("Richmond, VA", 2)],
    pagination: { page: 1, pageSize: 20, totalItems: 40, totalPages: 2 },
  },
};

const CACHED_NOW = new Date("2026-11-29T12:34:56.000Z");
const CACHED_NOW_ISO = CACHED_NOW.toISOString();

async function browse(searchParams: Record<string, string | string[] | undefined>) {
  const element = (await BrowseEvents({
    searchParams: Promise.resolve(searchParams),
  })) as ReactElement<ClientProps>;

  return element.props;
}

describe("BrowseEvents", () => {
  beforeEach(() => {
    searchEventsMock.mockReset();
    loadCurrentDateMock.mockReset();
    loadCurrentDateMock.mockResolvedValue(CACHED_NOW);
  });

  it("fetches only page 1 with the fixed page size for a hard URL containing page=3", async () => {
    searchEventsMock.mockResolvedValue(readyResult);

    const props = await browse({
      category: "concerts",
      page: "3",
      pageSize: "50",
      q: "ignored",
      sort: "not-a-sort",
    });

    expect(searchEventsMock).toHaveBeenCalledTimes(1);
    expect(searchEventsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "concerts",
        sort: "upcoming",
        page: 1,
        pageSize: 20,
      }),
    );
    expect(searchEventsMock.mock.calls[0]![0]).not.toHaveProperty("q");
    expect(searchEventsMock.mock.calls[0]![0]).not.toHaveProperty("range");
    expect(props.query.page).toBe(1);
    expect(props.query.sort).toBe("upcoming");
    expect(props.status).toBe("ready");
    expect(props.initialEvents).toHaveLength(2);
  });

  it("forwards a hard URL city to searchEvents", async () => {
    searchEventsMock.mockResolvedValue(readyResult);

    const props = await browse({ city: "Richmond, VA" });

    expect(props.query.city).toBe("Richmond, VA");
    expect(searchEventsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        city: "Richmond, VA",
        page: 1,
        pageSize: 20,
      }),
    );
  });

  it("uses the cached current date for nowIso", async () => {
    searchEventsMock.mockResolvedValue(readyResult);

    const props = await browse({ category: "concerts" });

    expect(loadCurrentDateMock).toHaveBeenCalledTimes(1);
    expect(loadCurrentDateMock).toHaveBeenCalledWith();
    expect(props).toMatchObject({
      query: {
        category: "concerts",
        page: 1,
        pageSize: 20,
        sort: "upcoming",
      },
      initialEvents: readyResult.data.events,
      pagination: readyResult.data.pagination,
      status: "ready",
    });
    expect(props.summary).toBeDefined();
    expect(Object.keys(props).sort()).toEqual([
      "initialEvents",
      "nowIso",
      "pagination",
      "query",
      "status",
      "summary",
    ]);
    expect(typeof props.nowIso).toBe("string");
    expect(props.nowIso).not.toBeInstanceOf(Promise);
    expect(props.nowIso).toBe(CACHED_NOW_ISO);
  });
});
