import type { ReactNode } from "react";

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { BrowseQuery } from "../lib/browse-query";
import { BROWSE_CATEGORIES } from "../lib/constants";
import { browseQuery as baseQuery } from "@/test/fixtures/browse";

vi.mock("@ticket-booking/ui/components/select", async () => import("@/test/mocks/select"));

vi.mock("@ticket-booking/ui/components/popover", () => ({
  Popover: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PopoverTrigger: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PopoverContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("@ticket-booking/ui/components/calendar", () => ({
  Calendar: () => <div data-slot="calendar" />,
}));

import { EventFilters } from "./event-filters";

const CITIES = [
  { value: "Taipei", label: "Taipei" },
  { value: "Kaohsiung", label: "Kaohsiung" },
];

function openSelect(trigger: HTMLElement): HTMLElement {
  fireEvent.click(trigger);

  const root = trigger.closest('[data-slot="select"]');

  if (!(root instanceof HTMLElement)) {
    throw new Error("Select trigger is not inside a mocked Select root");
  }

  return root;
}

function chooseSelectOption(trigger: HTMLElement, optionName: string): void {
  const root = openSelect(trigger);

  fireEvent.click(within(root).getByRole("option", { name: optionName }));
}

function renderFilters(query: BrowseQuery = baseQuery) {
  const onChange = vi.fn();

  render(<EventFilters cities={CITIES} query={query} onChange={onChange} />);

  return onChange;
}

describe("EventFilters", () => {
  it("renders category options from BROWSE_CATEGORIES", () => {
    renderFilters();

    const root = openSelect(screen.getByLabelText("Category"));

    for (const category of BROWSE_CATEGORIES) {
      const option = within(root).getByRole("option", { name: category.label });

      expect(option.getAttribute("data-value")).toBe(category.value);
    }
  });

  it("passes a selected category to onChange as BrowseQueryChanges", () => {
    const query: BrowseQuery = {
      ...baseQuery,
      category: "concerts",
      city: "Norfolk, VA",
      starts_after: "2027-03-01T00:00:00Z",
      starts_before: "2027-04-01T00:00:00Z",
    };
    const onChange = renderFilters(query);

    chooseSelectOption(screen.getByLabelText("Category"), "Comedy");

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({
      category: "comedy",
      city: "Norfolk, VA",
      starts_after: "2027-03-01T00:00:00Z",
      starts_before: "2027-04-01T00:00:00Z",
    });
  });

  it("maps the any-category sentinel to an undefined category", () => {
    const onChange = renderFilters({ ...baseQuery, category: "comedy" });

    chooseSelectOption(screen.getByLabelText("Category"), "Any category");

    expect(onChange).toHaveBeenCalledWith({
      category: undefined,
      city: undefined,
      starts_after: undefined,
      starts_before: undefined,
    });
  });

  it("passes a selected city to onChange while preserving the other filters", () => {
    const onChange = renderFilters({
      ...baseQuery,
      category: "theater",
      city: "Kaohsiung",
    });

    chooseSelectOption(screen.getByLabelText("City"), "Taipei");

    expect(onChange).toHaveBeenCalledWith({
      category: "theater",
      city: "Taipei",
      starts_after: undefined,
      starts_before: undefined,
    });
  });

  it("maps the any-city sentinel to an undefined city", () => {
    const onChange = renderFilters({ ...baseQuery, city: "Norfolk, VA" });

    chooseSelectOption(screen.getByLabelText("City"), "Any city");

    expect(onChange).toHaveBeenCalledWith({
      category: undefined,
      city: undefined,
      starts_after: undefined,
      starts_before: undefined,
    });
  });

  it("clears every filter and resets the sort in one change", () => {
    const onChange = renderFilters({
      ...baseQuery,
      category: "comedy",
      city: "Norfolk, VA",
      search: "jazz",
      sort: "title",
      starts_after: "2027-03-01T00:00:00Z",
      starts_before: "2027-04-01T00:00:00Z",
    });

    fireEvent.click(screen.getAllByRole("button", { name: "Clear all" })[0]!);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({
      category: undefined,
      city: undefined,
      search: undefined,
      sort: "upcoming",
      starts_after: undefined,
      starts_before: undefined,
    });
  });
});
