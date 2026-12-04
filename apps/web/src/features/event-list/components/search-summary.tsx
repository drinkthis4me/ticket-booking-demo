import type { EventListResponse } from "@ticket-booking/types";

import { buildBrowseHref } from "../lib/browse-url";
import type { BrowseQuery } from "../lib/browse-query";
import { categoryLabel } from "../lib/constants";
import { formatDateRangeLabel } from "@/lib/date/date-range";

import { CategoryChip } from "./category-chip";
import { FilterChip } from "./filter-chip";

interface SearchSummaryProps {
  query: BrowseQuery;
  pagination: EventListResponse["pagination"];
}

function titleFor(query: BrowseQuery): string {
  if (query.category) return categoryLabel(query.category);
  if (query.search) return `Results for “${query.search}”`;

  return "All events";
}

export function SearchSummary({ query, pagination }: SearchSummaryProps) {
  const count = `${pagination.totalItems} ${pagination.totalItems === 1 ? "event" : "events"}${
    query.city ? ` in ${query.city}` : ""
  }`;
  const dateRange = {
    starts_after: query.starts_after,
    starts_before: query.starts_before,
  };

  return (
    <header data-slot="search-summary" className="mb-6">
      <h1 className="type-display-2">{titleFor(query)}</h1>
      <p className="type-small text-slate mt-2">{count}</p>

      {(query.category ||
        query.city ||
        query.search ||
        query.starts_after ||
        query.starts_before) && (
        <div
          className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1"
          aria-label="Active filters"
        >
          {query.category ? (
            <CategoryChip
              category={query.category}
              href={buildBrowseHref(query, { category: undefined })}
            />
          ) : null}
          {query.city ? (
            <FilterChip
              label={`City: ${query.city}`}
              href={buildBrowseHref(query, { city: undefined })}
            />
          ) : null}
          {query.search ? (
            <FilterChip
              label={`Search: “${query.search}”`}
              href={buildBrowseHref(query, { search: undefined })}
            />
          ) : null}
          {(query.starts_after || query.starts_before) && (
            <FilterChip
              label={formatDateRangeLabel(dateRange)}
              href={buildBrowseHref(query, {
                starts_after: undefined,
                starts_before: undefined,
              })}
            />
          )}
        </div>
      )}
    </header>
  );
}
