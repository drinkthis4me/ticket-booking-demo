import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { routes } from "@/lib/routes";

import type { BrowseQuery } from "./browse-query";
import { WEB_DEFAULT_SORT } from "./constants";
import {
  buildBrowseHref,
  clearBrowseFilters,
  hasAppliedFilters,
  removePageMarkerFromCurrentUrl,
  setPageMarkerInCurrentUrl,
} from "./browse-url";

const query: BrowseQuery = {
  category: "concerts",
  city: "Norfolk, VA",
  search: "harbor",
  sort: "title",
  starts_after: "2027-03-01T09:00:00+08:00",
  starts_before: "2027-03-10T09:00:00+08:00",
  page: 3,
  pageSize: 50,
};

function setUrl(url: string): void {
  window.history.replaceState(null, "", url);
}

function spyOnReplaceState(): void {
  vi.spyOn(window.history, "replaceState").mockImplementation(() => undefined);
}

function resetUrl(url: string): void {
  vi.mocked(window.history.replaceState).mockRestore();
  setUrl(url);
  spyOnReplaceState();
}

describe("buildBrowseHref", () => {
  it("serializes only supported params, omits the default sort, and resets page", () => {
    expect(buildBrowseHref(query)).toBe(
      `${routes.events}?category=concerts&city=Norfolk%2C+VA&search=harbor&sort=title&starts_after=2027-03-01T09%3A00%3A00%2B08%3A00&starts_before=2027-03-10T09%3A00%3A00%2B08%3A00`,
    );

    expect(buildBrowseHref({ ...query, sort: WEB_DEFAULT_SORT, page: 7, pageSize: 99 })).toBe(
      `${routes.events}?category=concerts&city=Norfolk%2C+VA&search=harbor&starts_after=2027-03-01T09%3A00%3A00%2B08%3A00&starts_before=2027-03-10T09%3A00%3A00%2B08%3A00`,
    );
  });

  it("ignores unsupported params passed as runtime changes", () => {
    const href = buildBrowseHref(query, {
      q: "ignored",
      page: 9,
      pageSize: 100,
    } as never);

    expect(href).toBe(buildBrowseHref(query));
    expect(href).not.toContain("page=");
    expect(href).not.toContain("pageSize=");
    expect(href).not.toContain("q=");
  });

  it("applies one change while keeping the other filters and resetting page", () => {
    expect(buildBrowseHref(query, { category: undefined })).toBe(
      `${routes.events}?city=Norfolk%2C+VA&search=harbor&sort=title&starts_after=2027-03-01T09%3A00%3A00%2B08%3A00&starts_before=2027-03-10T09%3A00%3A00%2B08%3A00`,
    );
  });

  it("returns the bare events route when all filters are cleared", () => {
    expect(buildBrowseHref(query, clearBrowseFilters(query))).toBe(routes.events);
    expect(hasAppliedFilters({ ...query, ...clearBrowseFilters(query) })).toBe(false);
    expect(hasAppliedFilters(query)).toBe(true);
  });
});

describe("page markers", () => {
  beforeEach(() => {
    setUrl("/events?category=concerts&city=Norfolk%2C+VA&page=3#results");
    spyOnReplaceState();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("removes the page marker while preserving other params and the hash", () => {
    expect(removePageMarkerFromCurrentUrl()).toBe(true);

    expect(window.history.replaceState).toHaveBeenCalledWith(
      null,
      "",
      "/events?category=concerts&city=Norfolk%2C+VA#results",
    );
  });

  it("does nothing when no page marker is present", () => {
    resetUrl("/events?category=concerts");

    expect(removePageMarkerFromCurrentUrl()).toBe(false);
    expect(window.history.replaceState).not.toHaveBeenCalled();
  });

  it("sets or replaces the marker in place without preserving a stale page", () => {
    resetUrl("/events?category=concerts&page=2#results");

    setPageMarkerInCurrentUrl(4);

    expect(window.history.replaceState).toHaveBeenCalledWith(
      null,
      "",
      "/events?category=concerts&page=4#results",
    );
  });
});
