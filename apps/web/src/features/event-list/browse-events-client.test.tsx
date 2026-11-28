import { fireEvent, render, screen, within } from "@testing-library/react";
import * as nextNavigation from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { browseNowIso, browseQuery, makeBrowsePagination } from "@/test/fixtures/browse";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock("@ticket-booking/ui/components/select", async () => import("@/test/mocks/select"));

import { BrowseEventsClient } from "./browse-events-client";

function chooseSelectOption(trigger: HTMLElement, optionName: string): void {
  fireEvent.click(trigger);

  const root = trigger.closest('[data-slot="select"]');

  if (!(root instanceof HTMLElement)) {
    throw new Error("Select trigger is not inside a mocked Select root");
  }

  fireEvent.click(within(root).getByRole("option", { name: optionName }));
}

function renderClient(query: typeof browseQuery = browseQuery) {
  return render(
    <BrowseEventsClient
      query={query}
      initialEvents={[]}
      pagination={makeBrowsePagination({ totalItems: 0, totalPages: 0 })}
      nowIso={browseNowIso}
      status="ready"
      summary={<h1>All events</h1>}
    />,
  );
}

describe("BrowseEventsClient navigation", () => {
  beforeEach(() => {
    pushMock.mockReset();
    vi.spyOn(nextNavigation, "useRouter").mockReturnValue({
      push: pushMock,
      refresh: vi.fn(),
      replace: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
      prefetch: vi.fn(),
    } as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("pushes a page-reset href when sorting changes", () => {
    renderClient();

    chooseSelectOption(screen.getByLabelText("Sort"), "Title");

    expect(pushMock).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith("/events?sort=title");
  });

  it("pushes a trimmed search term and never includes a page marker", () => {
    renderClient();

    fireEvent.change(screen.getByLabelText("Search events, artists, venues"), {
      target: { value: "  harbor lights  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(pushMock).toHaveBeenCalledWith("/events?search=harbor+lights");
  });

  it("pushes a category filter change from the desktop filter rail", () => {
    renderClient();

    const categorySelect = screen.getAllByLabelText("Category")[0]!;

    chooseSelectOption(categorySelect, "Comedy");

    expect(pushMock).toHaveBeenCalledWith("/events?category=comedy");
  });

  it("pushes a city filter change from the desktop filter rail", () => {
    renderClient();

    const citySelect = screen.getAllByLabelText("City")[0]!;

    chooseSelectOption(citySelect, "Taipei");

    expect(pushMock).toHaveBeenCalledWith("/events?city=Taipei");
  });

  it("pushes a bare href when clear-all removes every filter", () => {
    renderClient({
      ...browseQuery,
      category: "comedy",
      city: "Norfolk, VA",
      search: "jazz",
      sort: "title",
      starts_after: "2027-03-01T00:00:00Z",
      starts_before: "2027-04-01T00:00:00Z",
    });

    fireEvent.click(screen.getAllByRole("button", { name: "Clear all" })[0]!);

    expect(pushMock).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith("/events");
  });
});
