"use client";

import { useBrowseNavigation } from "../lib/browse-navigation";
import { SortControls } from "./sort-controls";

export function ConnectedSortControls() {
  const { query, changeQuery } = useBrowseNavigation();

  return <SortControls value={query.sort} onChange={(sort) => changeQuery({ sort })} />;
}
