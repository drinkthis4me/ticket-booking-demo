import { beforeEach, describe, expect, it, vi } from "vitest";

import { dateTimeLocalToIso } from "@/lib/date/date-range";

const { searchEventsMock } = vi.hoisted(() => ({ searchEventsMock: vi.fn() }));

vi.mock("./search-events", () => ({ searchEvents: searchEventsMock }));

import { loadMoreEvents } from "./load-more-events";

const after = dateTimeLocalToIso("2027-03-01T09:00")!;
const before = dateTimeLocalToIso("2027-03-10T09:00")!;

const validQuery = {
  category: "concerts" as const,
  city: "Norfolk, VA",
  search: "harbor",
  sort: "upcoming",
  starts_after: after,
  starts_before: before,
  page: 1,
  pageSize: 20,
};

const readyResult = {
  status: "ready" as const,
  data: {
    events: [],
    pagination: { page: 2, pageSize: 20, totalItems: 40, totalPages: 2 },
  },
};

describe("loadMoreEvents", () => {
  beforeEach(() => {
    searchEventsMock.mockReset();
  });

  it("calls the cached search with a validated query, the requested page, and the fixed page size", async () => {
    searchEventsMock.mockResolvedValue(readyResult);

    await expect(loadMoreEvents({ ...validQuery, pageSize: 100 }, 2)).resolves.toBe(readyResult);

    expect(searchEventsMock).toHaveBeenCalledTimes(1);
    expect(searchEventsMock).toHaveBeenCalledWith({
      ...validQuery,
      page: 2,
      pageSize: 20,
    });
  });

  it("passes through unavailable and error results unchanged", async () => {
    const unavailable = { status: "unavailable" as const, message: "temporarily unavailable" };
    const error = { status: "error" as const, message: "bad payload" };

    searchEventsMock.mockResolvedValueOnce(unavailable).mockResolvedValueOnce(error);

    await expect(loadMoreEvents(validQuery, 3)).resolves.toEqual(unavailable);
    await expect(loadMoreEvents(validQuery, 4)).resolves.toEqual(error);
  });

  it.each([0, 1, 1.5, Number.NaN, -2])("rejects invalid page %s before searching", async (page) => {
    await expect(loadMoreEvents(validQuery, page)).resolves.toEqual({
      status: "error",
      message: "Invalid pagination request.",
    });

    expect(searchEventsMock).not.toHaveBeenCalled();
  });

  it.each([
    { ...validQuery, sort: "not-a-sort" },
    { ...validQuery, category: "opera" },
    { ...validQuery, pageSize: 0 },
    { ...validQuery, starts_after: before, starts_before: after },
  ])("rejects an invalid query before searching", async (query) => {
    await expect(loadMoreEvents(query as never, 2)).resolves.toEqual({
      status: "error",
      message: "Invalid pagination request.",
    });

    expect(searchEventsMock).not.toHaveBeenCalled();
  });
});
