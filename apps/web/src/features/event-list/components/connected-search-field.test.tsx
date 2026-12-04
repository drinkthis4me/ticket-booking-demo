import type { ReactElement } from "react";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { browseQuery } from "@/test/fixtures/browse";

const { useBrowseNavigationMock, changeQueryMock } = vi.hoisted(() => ({
  useBrowseNavigationMock: vi.fn(),
  changeQueryMock: vi.fn(),
}));

vi.mock("../lib/browse-navigation", () => ({
  useBrowseNavigation: useBrowseNavigationMock,
}));

import { ConnectedSearchField } from "./connected-search-field";
import { SearchField } from "./search-field";

interface SearchFieldProps {
  initialValue?: string;
  onSearch: (value: string) => void;
}

describe("ConnectedSearchField", () => {
  beforeEach(() => {
    useBrowseNavigationMock.mockReset();
    changeQueryMock.mockReset();
    useBrowseNavigationMock.mockReturnValue({
      query: browseQuery,
      changeQuery: changeQueryMock,
      navigationPending: false,
    });
  });

  it("keys SearchField by the current search term so it remounts when the query changes", () => {
    useBrowseNavigationMock.mockReturnValue({
      query: { ...browseQuery, search: "jazz" },
      changeQuery: changeQueryMock,
      navigationPending: false,
    });

    const element = ConnectedSearchField() as ReactElement<SearchFieldProps>;

    expect(element.type).toBe(SearchField);
    expect(element.key).toBe("jazz");
    expect(element.props.initialValue).toBe("jazz");
  });

  it("uses an empty key when there is no search term", () => {
    const element = ConnectedSearchField() as ReactElement<SearchFieldProps>;

    expect(element.key).toBe("");
    expect(element.props.initialValue).toBeUndefined();
  });

  it("forwards search changes through browse navigation", () => {
    const element = ConnectedSearchField() as ReactElement<SearchFieldProps>;

    element.props.onSearch("rock");

    expect(changeQueryMock).toHaveBeenCalledWith({ search: "rock" });
  });
});
