import type { ReactElement } from "react";
import { Suspense } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { eventSeatsHref } from "@/lib/routes";
import { renderWithAuthStore } from "@/test/auth-store-test-utils";
import { seatMap, makeSeatMap } from "@/test/fixtures/seat-map";

const { loadSeatMap, notFoundMock, redirectMock, notFoundError, redirectError } = vi.hoisted(() => {
  const notFoundError = new Error("NEXT_NOT_FOUND");
  const redirectError = new Error("NEXT_REDIRECT");

  return {
    loadSeatMap: vi.fn(),
    notFoundError,
    redirectError,
    notFoundMock: vi.fn(() => {
      throw notFoundError;
    }),
    redirectMock: vi.fn(() => {
      throw redirectError;
    }),
  };
});

vi.mock("next/navigation", () => ({
  notFound: notFoundMock,
  redirect: redirectMock,
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));
vi.mock("@/features/seat-selection/lib/load-seat-map", () => ({ loadSeatMap }));

import SeatSelectionRoutePage, { generateMetadata } from "./page";

type RouteProps = { params: Promise<{ slugAndId: string }> };

function paramsFor(slugAndId: string): RouteProps["params"] {
  return Promise.resolve({ slugAndId });
}

function routeChild(slugAndId: string): ReactElement<RouteProps> {
  const element = SeatSelectionRoutePage({ params: paramsFor(slugAndId) });
  const children = (element.props as { children: ReactElement<RouteProps> }).children;
  return children;
}

async function runRoute(slugAndId: string) {
  const child = routeChild(slugAndId);
  const Component = child.type as (props: RouteProps) => Promise<ReactElement>;
  return Component(child.props);
}

describe("SeatSelectionRoutePage", () => {
  beforeEach(() => {
    loadSeatMap.mockReset();
    notFoundMock.mockClear();
    redirectMock.mockClear();
  });

  it("calls notFound and skips the loader for an unparseable segment", async () => {
    await expect(runRoute("not-a-valid-segment")).rejects.toBe(notFoundError);

    expect(notFoundMock).toHaveBeenCalledTimes(1);
    expect(loadSeatMap).not.toHaveBeenCalled();
  });

  it("calls notFound when the seat map is missing", async () => {
    loadSeatMap.mockResolvedValue({ status: "not_found" });

    await expect(runRoute(`${seatMap.event.slug}-${seatMap.eventId}`)).rejects.toBe(notFoundError);

    expect(loadSeatMap).toHaveBeenCalledWith(seatMap.eventId);
    expect(notFoundMock).toHaveBeenCalledTimes(1);
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("redirects a mismatched slug to the canonical seat href", async () => {
    const data = makeSeatMap({ event: { ...seatMap.event, slug: "canonical-slug" } });

    loadSeatMap.mockResolvedValue({ status: "ready", data });

    await expect(runRoute(`stale-slug-${data.eventId}`)).rejects.toBe(redirectError);

    expect(redirectMock).toHaveBeenCalledWith(eventSeatsHref("canonical-slug", data.eventId));
    expect(notFoundMock).not.toHaveBeenCalled();
  });

  it("renders the unavailable state when seat selection is not available", async () => {
    loadSeatMap.mockResolvedValue({
      status: "unavailable",
      message: "Ticket sales have not started yet.",
    });

    const content = await runRoute(`${seatMap.event.slug}-${seatMap.eventId}`);

    render(content);

    expect(screen.getByText("Seats aren’t available right now.")).toBeTruthy();
    expect(screen.getByText("Ticket sales have not started yet.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Browse events" })).toBeTruthy();
  });

  it("renders the seat selection page when the URL slug matches", async () => {
    loadSeatMap.mockResolvedValue({ status: "ready", data: seatMap });

    const content = await runRoute(`${seatMap.event.slug}-${seatMap.eventId}`);

    renderWithAuthStore(content);

    expect(screen.getByText(seatMap.event.title)).toBeTruthy();
    expect(screen.getByRole("button", { name: "List view" })).toBeTruthy();
    expect(screen.getByLabelText("Interactive seat map")).toBeTruthy();
    expect(notFoundMock).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("streams the skeleton as the route fallback", () => {
    const element = SeatSelectionRoutePage({ params: paramsFor("anything") });

    expect(element.type).toBe(Suspense);

    const fallback = (element.props as { fallback: ReactElement }).fallback;
    const { container } = render(fallback);

    expect(container.querySelector('[data-slot="seat-selection-skeleton"]')).not.toBeNull();
  });
});

describe("generateMetadata", () => {
  beforeEach(() => {
    loadSeatMap.mockReset();
    notFoundMock.mockClear();
    redirectMock.mockClear();
  });

  it("returns not-found title for an unparseable segment without loading", async () => {
    await expect(generateMetadata({ params: paramsFor("not-a-valid-segment") })).resolves.toEqual({
      title: "Event not found — LiveTickets",
    });

    expect(loadSeatMap).not.toHaveBeenCalled();
  });

  it("returns a generic seat-selection title when the seat map is not ready", async () => {
    loadSeatMap.mockResolvedValue({ status: "unavailable", message: "Nope" });

    await expect(
      generateMetadata({ params: paramsFor(`${seatMap.event.slug}-${seatMap.eventId}`) }),
    ).resolves.toEqual({ title: "Select seats — LiveTickets" });
  });

  it("returns the event title and description when ready", async () => {
    loadSeatMap.mockResolvedValue({ status: "ready", data: seatMap });

    await expect(
      generateMetadata({ params: paramsFor(`${seatMap.event.slug}-${seatMap.eventId}`) }),
    ).resolves.toEqual({
      title: `Select seats — ${seatMap.event.title} — LiveTickets`,
      description: `Choose seats for ${seatMap.event.title} at ${seatMap.event.venue.name}.`,
    });
  });
});
