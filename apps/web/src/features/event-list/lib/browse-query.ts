import {
  categorySlugSchema,
  eventListQuerySchema,
  isoDatetimeSchema,
  type CategorySlug,
  type EventListQueryDto,
} from "@ticket-booking/types";

import { BROWSE_PAGE_SIZE, WEB_DEFAULT_SORT } from "./constants";

export type RawBrowseSearchParams = Record<string, string | string[] | undefined>;

/** Fully resolved, web-owned query. `page` is always 1 at entry. */
export type BrowseQuery = EventListQueryDto;

type DateRange = {
  starts_after?: string;
  starts_before?: string;
};

function lastValue(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value.at(-1) : value;
  const trimmed = raw?.trim();

  return trimmed || undefined;
}

function optionalString(value: string | string[] | undefined): string | undefined {
  return lastValue(value);
}

function validCategory(value: string | string[] | undefined): CategorySlug | undefined {
  const raw = lastValue(value);
  if (!raw) return undefined;

  const parsed = categorySlugSchema.safeParse(raw);

  return parsed.success ? parsed.data : undefined;
}

function validSort(value: string | string[] | undefined): string {
  const raw = lastValue(value);
  if (!raw) return WEB_DEFAULT_SORT;

  const parsed = eventListQuerySchema.safeParse({ sort: raw });

  return parsed.success ? parsed.data.sort : WEB_DEFAULT_SORT;
}

function validDateRange(
  startsAfter: string | string[] | undefined,
  startsBefore: string | string[] | undefined,
): DateRange {
  const after = lastValue(startsAfter);
  const before = lastValue(startsBefore);

  if (!after && !before) return {};

  const base = { page: 1, pageSize: BROWSE_PAGE_SIZE, sort: WEB_DEFAULT_SORT };
  const both = eventListQuerySchema.safeParse({
    ...base,
    starts_after: after,
    starts_before: before,
  });

  if (both.success) {
    return {
      starts_after: both.data.starts_after,
      starts_before: both.data.starts_before,
    };
  }

  const afterOnly = after
    ? eventListQuerySchema.safeParse({ ...base, starts_after: after })
    : undefined;
  const beforeOnly = before
    ? eventListQuerySchema.safeParse({ ...base, starts_before: before })
    : undefined;

  // Both endpoints are individually valid but contradictory (reversed): drop
  // the pair rather than forwarding a range the API schema would reject.
  if (after && before && afterOnly?.success && beforeOnly?.success) return {};

  return {
    starts_after: afterOnly?.success ? afterOnly.data.starts_after : undefined,
    starts_before: beforeOnly?.success ? beforeOnly.data.starts_before : undefined,
  };
}

/**
 * Accept only API-supported browse params. Unsupported params are ignored.
 * A hard navigation never uses `page` as an entry point: page 1 is always
 * fetched, and the client removes the transient marker from the URL.
 */
export function normalizeBrowseSearchParams(input: RawBrowseSearchParams): BrowseQuery {
  return {
    category: validCategory(input.category),
    city: optionalString(input.city),
    search: optionalString(input.search),
    sort: validSort(input.sort),
    ...validDateRange(input.starts_after, input.starts_before),
    page: 1,
    pageSize: BROWSE_PAGE_SIZE,
  };
}

/** Identity for the mounted result set. Deliberately excludes the page marker. */
export function browseQueryKey(query: BrowseQuery): string {
  return JSON.stringify([
    query.category ?? null,
    query.city ?? null,
    query.search ?? null,
    query.sort,
    query.starts_after ?? null,
    query.starts_before ?? null,
  ]);
}

export function isValidIsoDatetime(value: string | undefined): boolean {
  if (!value) return false;

  return isoDatetimeSchema.safeParse(value).success;
}
