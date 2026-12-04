import type { BrowseQuery } from "../lib/browse-query";
import { loadFilterOptions } from "../lib/load-filter-options";
import { ConnectedEventFilters } from "./connected-event-filters";

interface BrowseFilterOptionsSlotProps {
  query: BrowseQuery;
}

export async function BrowseFilterOptionsSlot({ query }: BrowseFilterOptionsSlotProps) {
  const filterOptionResult = await loadFilterOptions();
  const cities = filterOptionResult.status === "ready" ? filterOptionResult.data.cities : [];

  return <ConnectedEventFilters cities={cities} query={query} />;
}
