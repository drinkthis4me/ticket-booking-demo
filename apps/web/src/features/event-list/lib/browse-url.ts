import { routes } from "@/lib/routes";

import type { BrowseQuery } from "./browse-query";
import { BROWSE_PAGE_SIZE } from "./constants";
import { WEB_DEFAULT_SORT } from "./constants";

export type BrowseQueryChanges = Partial<Omit<BrowseQuery, "page" | "pageSize">>;

/**
 * Every filter/sort/search navigation resets to page 1 and drops the transient
 * page marker. Only supported API params are serialized.
 */
export function buildBrowseHref(query: BrowseQuery, changes: BrowseQueryChanges = {}): string {
  const next = { ...query, ...changes, page: 1, pageSize: BROWSE_PAGE_SIZE };
  const params = new URLSearchParams();

  if (next.category) params.set("category", next.category);
  if (next.city) params.set("city", next.city);
  if (next.search) params.set("search", next.search);
  if (next.sort !== WEB_DEFAULT_SORT) params.set("sort", next.sort);
  if (next.starts_after) params.set("starts_after", next.starts_after);
  if (next.starts_before) params.set("starts_before", next.starts_before);

  const search = params.toString();

  return search ? `${routes.events}?${search}` : routes.events;
}

export function clearBrowseFilters(query: BrowseQuery): BrowseQueryChanges {
  // Kept in the signature for call-site symmetry; the cleared state is fixed.
  void query;

  return {
    category: undefined,
    city: undefined,
    search: undefined,
    sort: WEB_DEFAULT_SORT,
    starts_after: undefined,
    starts_before: undefined,
  };
}

export function hasAppliedFilters(query: BrowseQuery): boolean {
  return Boolean(
    query.category || query.city || query.search || query.starts_after || query.starts_before,
  );
}

/** Remove the transient page marker after a hard navigation. */
export function removePageMarkerFromCurrentUrl(): boolean {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("page")) return false;

  url.searchParams.delete("page");
  window.history.replaceState(null, "", urlPathAndSearch(url));

  return true;
}

/** Keep `page` shareable for the current appended result set without a refetch. */
export function setPageMarkerInCurrentUrl(page: number): void {
  const url = new URL(window.location.href);

  url.searchParams.set("page", String(page));
  window.history.replaceState(null, "", urlPathAndSearch(url));
}

function urlPathAndSearch(url: URL): string {
  const search = url.searchParams.toString();

  return `${url.pathname}${search ? `?${search}` : ""}${url.hash}`;
}
