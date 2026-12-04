"use client";

import { useBrowseNavigation } from "../lib/browse-navigation";
import { SearchField } from "./search-field";

export function ConnectedSearchField() {
  const { query, changeQuery } = useBrowseNavigation();

  return (
    <SearchField
      key={query.search ?? ""}
      initialValue={query.search}
      onSearch={(search) => changeQuery({ search })}
    />
  );
}
