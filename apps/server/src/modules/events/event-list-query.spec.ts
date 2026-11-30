import type { Prisma } from "@/generated/prisma/client";
import { EventSeatStatus, EventStatus } from "@/generated/prisma/enums";
import { DEFAULT_EVENT_LIST_SORT, type EventListQueryDto } from "@ticket-booking/types";
import { describe, expect, it } from "vitest";
import { buildEventListIdsQuery, normalizePagination, orderEventsByIds } from "./event-list-query";

function makeQuery(overrides: Partial<EventListQueryDto> = {}): EventListQueryDto {
  return { sort: DEFAULT_EVENT_LIST_SORT, page: 1, pageSize: 20, ...overrides };
}

/** Flatten a Prisma.Sql tree into the text fragments and bound values it compiles to. */
function render(sql: Prisma.Sql) {
  return { text: sql.strings.join("?"), values: sql.values };
}

describe("normalizePagination", () => {
  it.each([
    [
      { page: -3, pageSize: 0 },
      { page: 1, pageSize: 1, skip: 0 },
    ],
    [
      { page: 1, pageSize: 20 },
      { page: 1, pageSize: 20, skip: 0 },
    ],
    [
      { page: 3, pageSize: 10 },
      { page: 3, pageSize: 10, skip: 20 },
    ],
    [
      { page: 2, pageSize: 500 },
      { page: 2, pageSize: 100, skip: 100 },
    ],
  ])("clamps and computes the offset for %o", (overrides, expected) => {
    expect(normalizePagination(makeQuery(overrides))).toEqual(expected);
  });
});

describe("buildEventListIdsQuery", () => {
  it("binds the published and available-seat statuses as parameters", () => {
    const { text, values } = render(buildEventListIdsQuery(makeQuery()));

    expect(text).toContain('WHERE e."status"::text = ?');
    expect(text).toContain('s."status"::text = ?');
    expect(values).toContain(EventStatus.PUBLISHED);
    expect(values).toContain(EventSeatStatus.AVAILABLE);
    expect(text).toContain('CAST(COUNT(*) OVER () AS int) AS "totalItems"');
    expect(text).toContain("OFFSET ? LIMIT ?");
  });

  it("binds category, city, search and half-open date bounds as parameters", () => {
    const { text, values } = render(
      buildEventListIdsQuery(
        makeQuery({
          category: "comedy",
          city: "Taipei",
          search: "  jazz  ",
          starts_after: "2026-07-01T00:00:00Z",
          starts_before: "2026-08-01T00:00:00Z",
          page: 3,
          pageSize: 10,
        }),
      ),
    );

    expect(text).toContain('AND c."slug" = ?');
    expect(text).toContain('AND lower(v."city") = lower(?)');
    expect(text).toContain('e."name" ILIKE ?');
    expect(text).toContain('OR e."subtitle" ILIKE ?');
    expect(text).toContain('OR e."description" ILIKE ?');
    expect(text).toContain('OR v."name" ILIKE ?');
    expect(text).toContain('OR v."city" ILIKE ?');
    expect(text).toContain('AND e."startsAt" >= ?');
    expect(text).toContain('AND e."startsAt" < ?');
    expect(text).not.toContain('e."startsAt" > ?');
    expect(text).not.toContain('e."startsAt" <= ?');

    expect(values).toContain("comedy");
    expect(values).toContain("Taipei");
    expect(values.filter((value) => value === "%jazz%")).toHaveLength(5);
    expect(values).toContainEqual(new Date("2026-07-01T00:00:00.000Z"));
    expect(values).toContainEqual(new Date("2026-08-01T00:00:00.000Z"));
    expect(values.slice(-2)).toEqual([20, 10]);
  });

  it("omits filters when their params are absent or blank", () => {
    const { text, values } = render(buildEventListIdsQuery(makeQuery({ search: "   " })));

    expect(text).not.toContain('c."slug"');
    expect(text).not.toContain('v."city") = lower');
    expect(text).not.toContain("ILIKE");
    expect(text).not.toContain('e."startsAt" >=');
    expect(text).not.toContain('e."startsAt" <');
    expect(values).not.toContain("%");
  });

  it("escapes LIKE wildcards and never interpolates user values into SQL identifiers", () => {
    const search = "jazz%_' OR 1=1 --";
    const city = 'Taipei\'; DROP TABLE "Event"; --';
    const { text, values } = render(buildEventListIdsQuery(makeQuery({ search, city })));

    expect(text).not.toContain("jazz");
    expect(text).not.toContain("DROP TABLE");
    expect(text).not.toContain("1=1");
    expect(values).toContain(`%jazz\\%\\_' OR 1=1 --%`);
    expect(values).toContain(city);
  });

  it("uses ascending upcoming with an id tie-breaker by default", () => {
    const { text } = render(buildEventListIdsQuery(makeQuery()));

    expect(text).toContain('ORDER BY matched."startsAt" ASC, matched."id" ASC');
    expect(text).not.toContain('ORDER BY matched."publishedAt" DESC NULLS LAST');
  });

  it("keeps an explicit -recently_announced sort descending", () => {
    const { text } = render(buildEventListIdsQuery(makeQuery({ sort: "-recently_announced" })));

    expect(text).toContain('ORDER BY matched."publishedAt" DESC NULLS LAST, matched."id" ASC');
  });

  it.each([
    ["title", 'ORDER BY matched."name" ASC, matched."id" ASC'],
    ["-title", 'ORDER BY matched."name" DESC, matched."id" ASC'],
    ["price", 'ORDER BY matched."minPriceMinor" ASC NULLS LAST, matched."id" ASC'],
    ["-price", 'ORDER BY matched."minPriceMinor" DESC NULLS LAST, matched."id" ASC'],
    ["upcoming", 'ORDER BY matched."startsAt" ASC, matched."id" ASC'],
    ["-upcoming", 'ORDER BY matched."startsAt" DESC, matched."id" ASC'],
    ["recently_announced", 'ORDER BY matched."publishedAt" ASC NULLS LAST, matched."id" ASC'],
    ["-recently_announced", 'ORDER BY matched."publishedAt" DESC NULLS LAST, matched."id" ASC'],
  ])("maps the whitelisted %s sort to %s", (sort, orderBy) => {
    const { text } = render(buildEventListIdsQuery(makeQuery({ sort })));

    expect(text).toContain(orderBy);
  });

  it("applies multiple sort keys in order and always ties by id ASC", () => {
    const { text } = render(buildEventListIdsQuery(makeQuery({ sort: "title,-price,upcoming" })));

    expect(text).toContain(
      'ORDER BY matched."name" ASC, matched."minPriceMinor" DESC NULLS LAST, matched."startsAt" ASC, matched."id" ASC',
    );
  });
});

describe("orderEventsByIds", () => {
  it("rehydrates rows in the database order without re-sorting them", () => {
    const first = { id: "id-2", title: "second" };
    const second = { id: "id-1", title: "first" };
    const third = { id: "id-3", title: "third" };
    const hydrated = [third, second, first];

    expect(orderEventsByIds(["id-2", "id-3", "id-1"], hydrated)).toEqual([first, third, second]);
    expect(hydrated).toEqual([third, second, first]);
  });

  it("ignores IDs with no hydrated event and events not requested", () => {
    const event = { id: "id-1" };

    expect(orderEventsByIds(["id-1", "missing", "id-2"], [event, { id: "id-3" }])).toEqual([event]);
    expect(orderEventsByIds([], [event])).toEqual([]);
  });
});
