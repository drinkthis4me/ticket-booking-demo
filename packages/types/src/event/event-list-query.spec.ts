import { describe, expect, it } from "vitest";
import {
  DEFAULT_EVENT_LIST_SORT,
  EVENT_LIST_SORT,
  EVENT_LIST_SORT_MAX_KEYS,
  eventListQuerySchema,
  parseEventSort,
} from "./event-list-query";

function parseQuery(input: unknown = {}) {
  return eventListQuerySchema.parse(input);
}

describe("parseEventSort", () => {
  it("parses ascending and descending sort tokens in order", () => {
    expect(parseEventSort("title,-price")).toEqual([
      { field: "title", direction: "asc" },
      { field: "price", direction: "desc" },
    ]);
  });

  it("treats + and a missing prefix as ascending and ignores surrounding whitespace", () => {
    expect(parseEventSort(" +title , -upcoming , recently_announced ")).toEqual([
      { field: "title", direction: "asc" },
      { field: "upcoming", direction: "desc" },
      { field: "recently_announced", direction: "asc" },
    ]);
  });
});

describe("eventListQuerySchema sort", () => {
  it("defaults to ascending upcoming when sort is missing", () => {
    const query = parseQuery();

    expect(DEFAULT_EVENT_LIST_SORT).toBe(EVENT_LIST_SORT.upcoming);
    expect(query.sort).toBe(DEFAULT_EVENT_LIST_SORT);
    expect(query.sort).toBe("upcoming");
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(20);
    expect(query.starts_after).toBeUndefined();
    expect(query.starts_before).toBeUndefined();
  });

  it("keeps the validated string verbatim so it can be forwarded as a URL param", () => {
    expect(parseQuery({ sort: "title,-price" }).sort).toBe("title,-price");
  });

  it.each(Object.values(EVENT_LIST_SORT))("accepts the %s key with both prefixes", (key) => {
    expect(parseQuery({ sort: key }).sort).toBe(key);
    expect(parseQuery({ sort: `+${key}` }).sort).toBe(`+${key}`);
    expect(parseQuery({ sort: `-${key}` }).sort).toBe(`-${key}`);
  });

  it("accepts up to three keys", () => {
    const sort = "title,price,upcoming";

    expect(parseQuery({ sort }).sort).toBe(sort);
    expect(EVENT_LIST_SORT_MAX_KEYS).toBe(3);
  });

  it("rejects more than three keys", () => {
    expect(
      eventListQuerySchema.safeParse({ sort: "title,price,upcoming,recently_announced" }).success,
    ).toBe(false);
  });

  it.each(["title,title", "title, +title", "-price,price", "upcoming,-upcoming"])(
    "rejects duplicate keys in %s",
    (sort) => {
      expect(eventListQuerySchema.safeParse({ sort }).success).toBe(false);
    },
  );

  it.each([
    "date",
    "title,unknown",
    "title; DROP TABLE events",
    "recently_announced,",
    "price,,title",
  ])("rejects unknown or malformed keys in %s", (sort) => {
    expect(eventListQuerySchema.safeParse({ sort }).success).toBe(false);
  });

  it("treats an empty sort param as absent and uses the default", () => {
    expect(parseQuery({ sort: "" }).sort).toBe(DEFAULT_EVENT_LIST_SORT);
    expect(parseQuery({ sort: undefined }).sort).toBe(DEFAULT_EVENT_LIST_SORT);
  });

  it("uses the last value when the sort param is repeated", () => {
    expect(parseQuery({ sort: ["price", "title"] }).sort).toBe("title");
    expect(parseQuery({ sort: ["price", ""] }).sort).toBe(DEFAULT_EVENT_LIST_SORT);
  });
});

describe("eventListQuerySchema start-time range", () => {
  it.each([
    "2026-07-01T10:00:00Z",
    "2026-07-01T10:00:00.123Z",
    "2026-07-01T10:00:00+08:00",
    "2026-07-01T10:00:00-05:00",
  ])("accepts the offset-qualified ISO datetime %s", (datetime) => {
    const query = parseQuery({ starts_after: datetime });

    expect(query.starts_after).toBe(datetime);
    expect(query.starts_before).toBeUndefined();
  });

  it.each(["2026-07-01T10:00:00", "2026-07-01", "07/01/2026 10:00:00"])(
    "rejects the datetime %s because it has no offset",
    (datetime) => {
      expect(eventListQuerySchema.safeParse({ starts_after: datetime }).success).toBe(false);
      expect(eventListQuerySchema.safeParse({ starts_before: datetime }).success).toBe(false);
    },
  );

  it("accepts a half-open range whose bounds are ordered", () => {
    const query = parseQuery({
      starts_after: "2026-07-01T00:00:00Z",
      starts_before: "2026-08-01T00:00:00+08:00",
    });

    expect(query.starts_after).toBe("2026-07-01T00:00:00Z");
    expect(query.starts_before).toBe("2026-08-01T00:00:00+08:00");
  });

  it.each([
    ["2026-08-01T00:00:00Z", "2026-07-01T00:00:00Z"],
    ["2026-07-01T00:00:00Z", "2026-07-01T00:00:00Z"],
    ["2026-07-01T14:00:00+08:00", "2026-07-01T05:00:00Z"],
  ])("rejects an inverted or equal range (%s, %s)", (startsAfter, startsBefore) => {
    const result = eventListQuerySchema.safeParse({
      starts_after: startsAfter,
      starts_before: startsBefore,
    });

    expect(result.success).toBe(false);
  });

  it("treats empty date params as absent instead of as a range", () => {
    const query = parseQuery({ starts_after: "", starts_before: "" });

    expect(query.starts_after).toBeUndefined();
    expect(query.starts_before).toBeUndefined();
  });

  it("uses the last value when a date param is repeated", () => {
    const valid = "2026-07-01T00:00:00Z";

    expect(parseQuery({ starts_after: ["bad", valid] }).starts_after).toBe(valid);
    expect(parseQuery({ starts_after: [valid, ""] }).starts_after).toBeUndefined();
    expect(
      parseQuery({ starts_before: ["", valid], starts_after: "2026-06-01T00:00:00Z" })
        .starts_before,
    ).toBe(valid);
  });
});
