import type { ReactElement } from "react";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { browseQuery } from "@/test/fixtures/browse";

const { loadFilterOptionsMock } = vi.hoisted(() => ({
  loadFilterOptionsMock: vi.fn(),
}));

vi.mock("../lib/load-filter-options", () => ({ loadFilterOptions: loadFilterOptionsMock }));

import { BrowseFilterOptionsSlot } from "./browse-filter-options-slot";

interface ConnectedEventFiltersProps {
  cities: { value: string; label: string }[];
  query: unknown;
}

describe("BrowseFilterOptionsSlot", () => {
  beforeEach(() => {
    loadFilterOptionsMock.mockReset();
  });

  it("loads filter options and passes cities to ConnectedEventFilters", async () => {
    const cities = [
      { value: "taipei", label: "Taipei" },
      { value: "kaohsiung", label: "Kaohsiung" },
    ];
    loadFilterOptionsMock.mockResolvedValue({ status: "ready", data: { cities } });

    const element = (await BrowseFilterOptionsSlot({
      query: browseQuery,
    })) as ReactElement<ConnectedEventFiltersProps>;

    expect(loadFilterOptionsMock).toHaveBeenCalledTimes(1);
    expect(loadFilterOptionsMock).toHaveBeenCalledWith();
    expect(element.props.cities).toEqual(cities);
    expect(element.props.query).toBe(browseQuery);
  });

  it("falls back to empty cities when filter options fail to load", async () => {
    loadFilterOptionsMock.mockResolvedValue({ status: "error" });

    const element = (await BrowseFilterOptionsSlot({
      query: browseQuery,
    })) as ReactElement<ConnectedEventFiltersProps>;

    expect(loadFilterOptionsMock).toHaveBeenCalledTimes(1);
    expect(element.props.cities).toEqual([]);
    expect(element.props.query).toBe(browseQuery);
  });
});
