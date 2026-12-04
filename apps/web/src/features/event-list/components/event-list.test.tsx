import type { ComponentProps } from "react";

import { act, fireEvent, render, screen } from "@testing-library/react";
import * as nextNavigation from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  browseNowIso,
  browseQuery,
  makeBrowseEvent,
  makeBrowsePagination,
} from "@/test/fixtures/browse";

const { loadMoreEventsMock, pushMock, refreshMock, useBrowseNavigationMock } = vi.hoisted(() => ({
  loadMoreEventsMock: vi.fn(),
  pushMock: vi.fn(),
  refreshMock: vi.fn(),
  useBrowseNavigationMock: vi.fn(),
}));

vi.mock("../lib/load-more-events", () => ({ loadMoreEvents: loadMoreEventsMock }));
vi.mock("../lib/browse-navigation", () => ({
  useBrowseNavigation: useBrowseNavigationMock,
  BrowseNavigationProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import { eventViewStore } from "../lib/event-view-store";
import { EventList } from "./event-list";
import { EventListSkeleton } from "./event-list-skeleton";
import { ListViewToggle } from "./list-view-toggle";

const first = makeBrowseEvent("one", "First event");
const second = makeBrowseEvent("two", "Second event");
const third = makeBrowseEvent("three", "Third event");

type Props = ComponentProps<typeof EventList>;

function renderList(overrides: Partial<Props> = {}) {
  const props: Props = {
    query: { ...browseQuery, category: "concerts" },
    initialEvents: [first, second],
    pagination: makeBrowsePagination({ totalItems: 40, totalPages: 2 }),
    nowIso: browseNowIso,
    status: "ready",
    ...overrides,
  };

  return render(<EventList {...props} />);
}

describe("EventList", () => {
  beforeEach(() => {
    loadMoreEventsMock.mockReset();
    pushMock.mockReset();
    refreshMock.mockReset();
    useBrowseNavigationMock.mockReset();
    useBrowseNavigationMock.mockReturnValue({
      query: { ...browseQuery, category: "concerts" },
      changeQuery: vi.fn(),
      navigationPending: false,
    });
    vi.spyOn(nextNavigation, "useRouter").mockReturnValue({
      push: pushMock,
      replace: vi.fn(),
      refresh: refreshMock,
      back: vi.fn(),
      forward: vi.fn(),
      prefetch: vi.fn(),
    } as never);
    window.localStorage.removeItem("browse-event-view");
    eventViewStore.setView("cards");
    eventViewStore.setView("list");
    window.history.replaceState(null, "", "/events?category=concerts");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders one row per initial event in list view", () => {
    const { container } = renderList();

    expect(container.querySelector('[data-slot="event-list"]')?.getAttribute("data-view")).toBe(
      "list",
    );
    const rows = container.querySelector('[data-slot="event-list"] ul')!;

    expect(container.querySelectorAll("ul > li")).toHaveLength(2);
    expect(rows.className).toContain("mt-6 flex flex-col gap-4 border-b");
    expect(rows.className).not.toContain("space-y-4");
    const items = Array.from(rows.querySelectorAll("li"));

    expect(items.every((item) => item.className === "")).toBe(true);
    expect(
      items.every((item) => {
        const link = item.querySelector("a");

        return Boolean(
          link?.className.includes("border-ash") && link.className.includes("border-t"),
        );
      }),
    ).toBe(true);
    expect(screen.getByRole("link", { name: /First event/ })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Second event/ })).toBeTruthy();
    expect(container.querySelector('[data-slot="event-list-skeleton"]')).toBeNull();
    expect(container.querySelector('[data-slot="event-list"]')?.getAttribute("aria-busy")).toBe(
      "false",
    );
  });

  it("appends unseen events, dedupes, marks the page, and shows a skeleton below existing rows", async () => {
    let resolveLoad: (value: unknown) => void = () => undefined;
    loadMoreEventsMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLoad = resolve;
        }),
    );
    const replaceState = vi.spyOn(window.history, "replaceState");

    const { container } = renderList();
    fireEvent.click(screen.getByRole("button", { name: "Show 20 more" }));

    const skeleton = container.querySelector('[data-slot="event-list-skeleton"]');
    const rows = container.querySelector('[data-slot="event-list"] ul');

    expect(skeleton).not.toBeNull();
    expect(loadMoreEventsMock).toHaveBeenCalledWith(
      expect.objectContaining({ category: "concerts", page: 1, pageSize: 20 }),
      2,
    );
    expect(rows).not.toBeNull();
    expect(
      rows!.compareDocumentPosition(skeleton!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: /First event/ })).toBeTruthy();
    expect(screen.queryByText("Loading events�K")).toBeNull();
    expect(pushMock).not.toHaveBeenCalled();

    await act(async () => {
      resolveLoad({
        status: "ready",
        data: {
          events: [second, third],
          pagination: makeBrowsePagination({ page: 2 }),
        },
      });
    });

    expect(loadMoreEventsMock).toHaveBeenCalledTimes(1);
    expect(container.querySelectorAll("ul > li")).toHaveLength(3);
    expect(screen.getByRole("link", { name: /Third event/ })).toBeTruthy();
    expect(
      screen.getAllByRole("link").filter((link) => link.textContent?.includes("Second event")),
    ).toHaveLength(1);
    expect(replaceState).toHaveBeenCalledWith(null, "", "/events?category=concerts&page=2");
    expect(container.querySelector('[data-slot="event-list-skeleton"]')).toBeNull();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("shows an unavailable message when an append fails upstream", async () => {
    loadMoreEventsMock.mockResolvedValue({
      status: "unavailable",
      message: "search is down",
    });

    renderList();
    fireEvent.click(screen.getByRole("button", { name: "Show 20 more" }));

    const alert = await screen.findByRole("alert");

    expect(alert.textContent).toContain("Events are temporarily unavailable. Try again.");
    expect(screen.queryByText("Loading events�K")).toBeNull();
    expect(screen.getByRole("link", { name: /First event/ })).toBeTruthy();
  });

  it.each([
    [{ status: "error", message: "bad payload" }, "We couldn't load more events. Try again."],
    [new Error("network down"), "We couldn't load more events. Try again."],
  ] as const)("shows a compact error for a failed append", async (result, message) => {
    if (result instanceof Error) {
      loadMoreEventsMock.mockRejectedValue(result);
    } else {
      loadMoreEventsMock.mockResolvedValue(result);
    }

    renderList();
    fireEvent.click(screen.getByRole("button", { name: "Show 20 more" }));

    const alert = await screen.findByRole("alert");

    expect(alert.textContent).toContain(message);
    expect(alert.className).toContain("mt-4 py-6");
    expect(screen.getByRole("link", { name: /First event/ })).toBeTruthy();
  });

  it("keeps rows visible and adds a skeleton while a filter navigation is pending", () => {
    useBrowseNavigationMock.mockReturnValue({
      query: { ...browseQuery, category: "concerts" },
      changeQuery: vi.fn(),
      navigationPending: true,
    });

    const { container } = renderList();

    expect(screen.getByRole("link", { name: /First event/ })).toBeTruthy();
    expect(container.querySelector('[data-slot="event-list-skeleton"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="event-list"]')?.getAttribute("aria-busy")).toBe(
      "true",
    );
    expect(screen.queryByText("Loading events�K")).toBeNull();
  });

  it("shows the initial error copy and refreshes on Try again", () => {
    const { container } = renderList({ status: "unavailable", initialEvents: [] });

    expect(screen.getByRole("alert").textContent).toContain("We couldn't load events. Try again.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    expect(container.querySelectorAll("ul > li")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Show 20 more" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });

  it("shows a single browse-all link in the empty state", () => {
    const { container } = renderList({
      initialEvents: [],
      pagination: makeBrowsePagination({ totalItems: 0, totalPages: 0 }),
    });

    expect(
      screen.getByText("No events match those filters. Try a different city or date."),
    ).toBeTruthy();
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Browse all events" }).getAttribute("href")).toBe(
      "/events",
    );
    expect(screen.queryByRole("link", { name: "Clear filters" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Show 20 more" })).toBeNull();
    expect(container.querySelector('[data-slot="event-list-skeleton"]')).toBeNull();
  });

  it("switches to card view through the shared view store", () => {
    const { container } = render(
      <>
        <ListViewToggle />
        <EventList
          query={{ ...browseQuery, category: "concerts" }}
          initialEvents={[first, second]}
          pagination={makeBrowsePagination()}
          nowIso={browseNowIso}
          status="ready"
        />
      </>,
    );

    expect(container.querySelector('[data-slot="event-list"]')?.getAttribute("data-view")).toBe(
      "list",
    );

    fireEvent.click(screen.getByLabelText("Cards view"));

    expect(container.querySelector('[data-slot="event-list"]')?.getAttribute("data-view")).toBe(
      "cards",
    );
    expect(container.querySelector("[data-view='cards'] ul")).toBeNull();
    expect(screen.getByRole("link", { name: /First event/ })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Second event/ })).toBeTruthy();
    expect(window.localStorage.getItem("browse-event-view")).toBe("cards");

    fireEvent.click(screen.getByLabelText("Rows view"));

    expect(container.querySelector('[data-slot="event-list"]')?.getAttribute("data-view")).toBe(
      "list",
    );
    expect(window.localStorage.getItem("browse-event-view")).toBe("list");
  });
});

describe("EventListSkeleton", () => {
  beforeEach(() => {
    eventViewStore.setView("cards");
    eventViewStore.setView("list");
  });

  it("mirrors list rows with static concrete blocks", () => {
    const { container } = render(<EventListSkeleton count={3} />);
    const skeleton = container.querySelector('[data-slot="event-list-skeleton"]');

    expect(skeleton?.getAttribute("data-view")).toBe("list");
    expect(skeleton?.getAttribute("aria-busy")).toBe("true");
    expect(skeleton?.querySelectorAll("ul > li")).toHaveLength(3);
    expect(skeleton?.querySelector("ul")?.className).toContain("mt-6 flex flex-col gap-4 border-b");
    expect(skeleton?.querySelector("ul")?.className).not.toContain("space-y-4");
    expect(container.innerHTML).not.toMatch(/animate|shimmer|gradient|spin/i);
    expect(screen.queryByText("Loading events�K")).toBeNull();
  });

  it("mirrors the card grid when the store is in cards view", () => {
    eventViewStore.setView("cards");
    const { container } = render(<EventListSkeleton count={4} />);
    const skeleton = container.querySelector('[data-slot="event-list-skeleton"]');

    expect(skeleton?.getAttribute("data-view")).toBe("cards");
    expect(skeleton?.querySelector("div.grid")?.className).toContain("lg:grid-cols-3");
    expect(skeleton?.querySelectorAll("div.grid > div")).toHaveLength(4);
    expect(container.innerHTML).not.toMatch(/animate|shimmer|gradient|spin/i);
  });
});
