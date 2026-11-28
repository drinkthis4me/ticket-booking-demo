import { eventListQuerySchema, type EventListQueryDto } from "@ticket-booking/types";
import { describe, expect, expectTypeOf, it, vi } from "vitest";

import { dateTimeLocalToIso } from "@/lib/date/date-range";
import { makeBrowsePagination } from "@/test/fixtures/browse";

const { apiRequestMock, cacheLife, cacheTag } = vi.hoisted(() => ({
  apiRequestMock: vi.fn(),
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));

vi.mock("next/cache", () => ({ cacheLife, cacheTag }));
vi.mock("@/lib/api/http", () => ({ apiRequest: apiRequestMock }));

import {
  browseQueryKey,
  normalizeBrowseSearchParams,
  type BrowseQuery,
  type RawBrowseSearchParams,
} from "./browse-query";
import { WEB_DEFAULT_SORT } from "./constants";
import { searchEvents } from "./search-events";

const after = dateTimeLocalToIso("2027-03-01T09:00")!;
const before = dateTimeLocalToIso("2027-03-10T09:00")!;

describe("normalizeBrowseSearchParams", () => {
  it("accepts only API-supported params and always resets paging", () => {
    const query = normalizeBrowseSearchParams({
      category: "concerts",
      city: "Norfolk, VA",
      search: "harbor",
      sort: "title",
      starts_after: after,
      starts_before: before,
      q: "ignored",
      range: "this-week",
      pageSize: "50",
      page: "3",
    });

    expect(query).toEqual({
      category: "concerts",
      city: "Norfolk, VA",
      search: "harbor",
      sort: "title",
      starts_after: after,
      starts_before: before,
      page: 1,
      pageSize: 20,
    });
  });

  it("uses the last value of repeated params and trims whitespace", () => {
    const query = normalizeBrowseSearchParams({
      category: ["opera", "concerts"],
      city: ["Norfolk, VA", "  ", "Richmond, VA"],
      search: ["jazz", "sable"],
      sort: ["not-a-sort", "title,price"],
      starts_after: ["not-a-date", after],
      starts_before: ["", before],
    });

    expect(query.category).toBe("concerts");
    expect(query.city).toBe("Richmond, VA");
    expect(query.search).toBe("sable");
    expect(query.sort).toBe("title,price");
    expect(query.starts_after).toBe(after);
    expect(query.starts_before).toBe(before);
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(20);
  });

  it("falls back to the web default sort and drops invalid categorical values", () => {
    expect(
      normalizeBrowseSearchParams({ sort: "not-a-sort", category: "opera", city: "  " }),
    ).toEqual({
      sort: WEB_DEFAULT_SORT,
      page: 1,
      pageSize: 20,
    });
    expect(WEB_DEFAULT_SORT).toBe("upcoming");
  });

  it("drops only the invalid endpoint of a date range", () => {
    const afterOnly = normalizeBrowseSearchParams({
      starts_after: after,
      starts_before: "not-a-date",
    });
    const beforeOnly = normalizeBrowseSearchParams({
      starts_after: "not-a-date",
      starts_before: before,
    });

    expect(afterOnly.starts_after).toBe(after);
    expect(afterOnly.starts_before).toBeUndefined();
    expect(beforeOnly.starts_after).toBeUndefined();
    expect(beforeOnly.starts_before).toBe(before);
  });

  it("does not pass a reversed date range to the API", () => {
    const query = normalizeBrowseSearchParams({
      starts_after: before,
      starts_before: after,
    });

    expect(query.starts_after).toBeUndefined();
    expect(query.starts_before).toBeUndefined();
    expect(eventListQuerySchema.safeParse(query).success).toBe(true);
  });

  it("trims strings before forwarding them", () => {
    const query = normalizeBrowseSearchParams({
      city: "  Washington, DC  ",
      search: "  nights  ",
      sort: "  upcoming  ",
    });

    expect(query.city).toBe("Washington, DC");
    expect(query.search).toBe("nights");
    expect(query.sort).toBe(WEB_DEFAULT_SORT);
  });
});

describe("normalized browse query API contract", () => {
  const cases: Array<[string, RawBrowseSearchParams]> = [
    ["an empty URL", {}],
    [
      "a URL with unsupported and overridden paging params",
      {
        q: "ignored",
        range: "this-week",
        page: "3",
        pageSize: "50",
        category: "opera",
        sort: "not-a-sort",
      },
    ],
    [
      "a fully populated URL",
      {
        category: "concerts",
        city: " Norfolk, VA ",
        search: " harbor ",
        sort: "title,price",
        starts_after: after,
        starts_before: before,
      },
    ],
  ];

  it.each(cases)("is accepted by eventListQuerySchema for %s", (_label, raw) => {
    const query = normalizeBrowseSearchParams(raw);
    const parsed = eventListQuerySchema.safeParse(query);

    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data).toEqual(query);
    expect(parsed.data.page).toBe(1);
    expect(parsed.data.pageSize).toBe(20);
    expect(query).not.toHaveProperty("q");
    expect(query).not.toHaveProperty("range");
  });

  it("is passed to searchEvents directly, without conversion", async () => {
    const query = normalizeBrowseSearchParams({
      category: "concerts",
      city: "Norfolk, VA",
      search: "harbor",
      sort: "title",
      starts_after: after,
      starts_before: before,
      page: "3",
      pageSize: "50",
    });
    const response = {
      events: [],
      pagination: makeBrowsePagination({ totalItems: 0, totalPages: 0 }),
    };

    apiRequestMock.mockReset();
    cacheLife.mockReset();
    cacheTag.mockReset();
    apiRequestMock.mockResolvedValue(response);

    await expect(searchEvents(query)).resolves.toEqual({ status: "ready", data: response });

    expect(apiRequestMock).toHaveBeenCalledTimes(1);
    expect(apiRequestMock).toHaveBeenCalledWith("/events", { query });
    expect(cacheTag).toHaveBeenCalledWith("events-search");
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });

  it("keeps BrowseQuery interchangeable with EventListQueryDto", () => {
    expectTypeOf<BrowseQuery>().toEqualTypeOf<EventListQueryDto>();
    expectTypeOf<BrowseQuery>().toExtend<EventListQueryDto>();
    expectTypeOf<EventListQueryDto>().toExtend<BrowseQuery>();

    const query = normalizeBrowseSearchParams({});
    expectTypeOf(query).toExtend<Parameters<typeof searchEvents>[0]>();
  });
});

describe("browseQueryKey", () => {
  it("ignores the transient page marker and the fixed page size", () => {
    const query = {
      category: "concerts" as const,
      sort: WEB_DEFAULT_SORT,
      page: 3,
      pageSize: 20,
    };

    expect(browseQueryKey(query)).toBe(browseQueryKey({ ...query, page: 8, pageSize: 50 }));
    expect(browseQueryKey(query)).not.toBe(browseQueryKey({ ...query, category: "comedy" }));
  });
});
