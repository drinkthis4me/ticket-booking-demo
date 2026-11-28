import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { browseQuery } from "@/test/fixtures/browse";

import { SearchSummary } from "./search-summary";

const starts_after = "2027-03-01T09:00:00+08:00";
const starts_before = "2027-03-10T09:00:00+08:00";
const dash = String.fromCharCode(8211);
const openQuote = String.fromCharCode(8220);
const closeQuote = String.fromCharCode(8221);

const pagination = {
  page: 1,
  pageSize: 20,
  totalItems: 42,
  totalPages: 3,
};

describe("SearchSummary", () => {
  it("titles the category, counts results with the city, and links each chip to its removal", () => {
    const { container } = render(
      <SearchSummary
        query={{
          ...browseQuery,
          category: "concerts",
          city: "Norfolk, VA",
          search: "harbor",
          starts_after,
          starts_before,
        }}
        pagination={pagination}
      />,
    );

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Concerts");
    expect(screen.getByText("42 events in Norfolk, VA")).toBeTruthy();

    const chips = within(screen.getByLabelText("Active filters")).getAllByRole("link");

    expect(chips.map((chip) => chip.getAttribute("aria-label"))).toEqual([
      "Remove Concerts filter",
      "Remove City: Norfolk, VA filter",
      `Remove Search: ${openQuote}harbor${closeQuote} filter`,
      `Remove Mar 1 ${dash} Mar 10 filter`,
    ]);
    expect(chips.map((chip) => chip.getAttribute("href"))).toEqual([
      "/events?city=Norfolk%2C+VA&search=harbor&starts_after=2027-03-01T09%3A00%3A00%2B08%3A00&starts_before=2027-03-10T09%3A00%3A00%2B08%3A00",
      "/events?category=concerts&search=harbor&starts_after=2027-03-01T09%3A00%3A00%2B08%3A00&starts_before=2027-03-10T09%3A00%3A00%2B08%3A00",
      "/events?category=concerts&city=Norfolk%2C+VA&starts_after=2027-03-01T09%3A00%3A00%2B08%3A00&starts_before=2027-03-10T09%3A00%3A00%2B08%3A00",
      "/events?category=concerts&city=Norfolk%2C+VA&search=harbor",
    ]);
    expect(container.querySelector('[data-slot="search-summary"]')).not.toBeNull();
  });

  it("uses the search text as the title when no category is selected", () => {
    render(
      <SearchSummary
        query={{ ...browseQuery, search: "jazz" }}
        pagination={{ ...pagination, totalItems: 1 }}
      />,
    );

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      `Results for ${openQuote}jazz${closeQuote}`,
    );
    expect(screen.getByText("1 event")).toBeTruthy();
    expect(screen.queryByRole("link")).not.toBeNull();
  });

  it("omits chips entirely when no filters are applied", () => {
    render(<SearchSummary query={browseQuery} pagination={pagination} />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("All events");
    expect(screen.getByText("42 events")).toBeTruthy();
    expect(screen.queryByLabelText("Active filters")).toBeNull();
  });

  it("keeps a non-default sort on chip links and always drops the page marker", () => {
    render(
      <SearchSummary
        query={{ ...browseQuery, city: "Richmond, VA", sort: "price", page: 3 }}
        pagination={pagination}
      />,
    );

    const chip = screen.getByLabelText("Active filters").querySelector("a");

    expect(chip?.getAttribute("href")).toBe("/events?sort=price");
    expect(chip?.getAttribute("href")).not.toContain("page=");
  });
});
