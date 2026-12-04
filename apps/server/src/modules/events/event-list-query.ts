import { Prisma } from "@/generated/prisma/client";
import { EventSeatStatus, EventStatus } from "@/generated/prisma/enums";
import {
  MAX_PAGE_SIZE,
  parseEventSort,
  type EventListQueryDto,
  type EventSort,
  type EventSortDirection,
} from "@ticket-booking/types";

export type SortedEventIdsRow = { id: string; totalItems: number };

export function normalizePagination(query: EventListQueryDto) {
  const page = Math.max(1, query.page);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, query.pageSize));

  return { page, pageSize, skip: (page - 1) * pageSize };
}

function ilikePattern(value: string): string {
  return `%${value.replace(/[\\%_]/g, "\\$&")}%`;
}

function orderByFragment(
  field: EventSort["field"] | "id",
  direction: EventSortDirection,
): Prisma.Sql {
  const dir = direction === "desc" ? Prisma.sql`DESC` : Prisma.sql`ASC`;

  switch (field) {
    case "title":
      return Prisma.sql`matched."name" ${dir}`;
    case "price":
      // Sold-out events have no min price; keep them last in both directions.
      return Prisma.sql`matched."minPriceMinor" ${dir} NULLS LAST`;
    case "upcoming":
      return Prisma.sql`matched."startsAt" ${dir}`;
    case "recently_announced":
      // Events that have not been published stay last in both directions.
      return Prisma.sql`matched."publishedAt" ${dir} NULLS LAST`;
    case "id":
      return Prisma.sql`matched."id" ${dir}`;
  }
}

/**
 * Compute filtering, ordering, total count and page offsets in PostgreSQL.
 * Only whitelisted identifiers and keywords are interpolated; every user
 * value is passed as a bound parameter.
 */
export function buildEventListIdsQuery(query: EventListQueryDto): Prisma.Sql {
  const { skip, pageSize } = normalizePagination(query);
  const category = query.category ?? null;
  const city = query.city ?? null;
  const search = query.search?.trim() || null;
  const startsAfter = query.starts_after ? new Date(query.starts_after) : null;
  const startsBefore = query.starts_before ? new Date(query.starts_before) : null;

  const filters: Prisma.Sql[] = [Prisma.sql`e."status"::text = ${EventStatus.PUBLISHED}`];

  if (category) {
    filters.push(Prisma.sql`c."slug" = ${category}`);
  }
  if (city) {
    filters.push(Prisma.sql`lower(v."city") = lower(${city})`);
  }
  if (search) {
    const pattern = ilikePattern(search);
    filters.push(Prisma.sql`(
      e."name" ILIKE ${pattern}
      OR e."subtitle" ILIKE ${pattern}
      OR e."description" ILIKE ${pattern}
      OR v."name" ILIKE ${pattern}
      OR v."city" ILIKE ${pattern}
    )`);
  }
  if (startsAfter) {
    filters.push(Prisma.sql`e."startsAt" >= ${startsAfter}`);
  }
  if (startsBefore) {
    filters.push(Prisma.sql`e."startsAt" < ${startsBefore}`);
  }

  const orderBy = [...parseEventSort(query.sort), { field: "id", direction: "asc" } as const].map(
    ({ field, direction }) => orderByFragment(field, direction),
  );

  return Prisma.sql`
    WITH matched AS (
      SELECT e."id", e."name", e."startsAt", e."publishedAt",
             minPrice."priceMinor" AS "minPriceMinor"
      FROM "Event" e
      LEFT JOIN "Category" c ON c."id" = e."categoryId"
      LEFT JOIN "Venue" v ON v."id" = e."venueId"
      LEFT JOIN LATERAL (
        SELECT MIN(pt."priceMinor") AS "priceMinor"
        FROM "EventSeat" s
        JOIN "EventPriceTier" pt ON pt."id" = s."priceTierId"
        WHERE s."eventId" = e."id" AND s."status"::text = ${EventSeatStatus.AVAILABLE}
      ) minPrice ON TRUE
      WHERE ${Prisma.join(filters, " AND ")}
    ), ranked AS (
      SELECT "id", CAST(COUNT(*) OVER () AS int) AS "totalItems"
      FROM matched
      ORDER BY ${Prisma.join(orderBy, ", ")}
      OFFSET ${skip} LIMIT ${pageSize}
    )
    SELECT "id", "totalItems" FROM ranked
  `;
}

/** Rehydrate the DB-ordered page without re-sorting it in application code. */
export function orderEventsByIds<T extends { id: string }>(ids: string[], events: T[]): T[] {
  const byId = new Map(events.map((event) => [event.id, event]));

  return ids.map((id) => byId.get(id)).filter((event): event is T => event !== undefined);
}
