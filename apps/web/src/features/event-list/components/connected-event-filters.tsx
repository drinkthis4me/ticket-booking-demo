"use client";

import type { CityFilterOption } from "@ticket-booking/types";

import type { BrowseQuery } from "../lib/browse-query";
import { useBrowseNavigation } from "../lib/browse-navigation";
import { EventFilters } from "./event-filters";

interface ConnectedEventFiltersProps {
  cities: ReadonlyArray<CityFilterOption>;
  query: BrowseQuery;
}

export function ConnectedEventFilters({ cities, query }: ConnectedEventFiltersProps) {
  const { changeQuery } = useBrowseNavigation();

  return <EventFilters cities={cities} query={query} onChange={changeQuery} />;
}
