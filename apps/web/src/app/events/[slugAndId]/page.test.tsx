import type { ReactElement } from "react";
import { Suspense } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { eventHref } from "@/lib/routes";
import { eventDetail, makeEventDetail } from "@/test/fixtures/event-detail";

const { loadEventDetail, notFoundMock, redirectMock, notFoundError, redirectError } = vi.hoisted(
  () => {
    const notFoundError = new Error("NEXT_NOT_FOUND");
    const redirectError = new Error("NEXT_REDIRECT");

    return {
      loadEventDetail: vi.fn(),
      notFoundError,
      redirectError,
      notFoundMock: vi.fn(() => {
        throw notFoundError;
      }),
      redirectMock: vi.fn(() => {
        throw redirectError;
      }),
    };
  },
);

vi.mock("next/navigation", () => ({ notFound: notFoundMock, redirect: redirectMock }));
vi.mock("@/features/event-detail/lib/load-event-detail", () => ({ loadEventDetail }));

import EventDetailRoute, { generateMetadata } from "./page";

type RouteProps = { params: Promise<{ slugAndId: string }> };

function paramsFor(slugAndId: string): RouteProps["params"] {
  return Promise.resolve({ slugAndId });
}

function routeChild(slugAndId: string): ReactElement<RouteProps> {
  const element = EventDetailRoute({ params: paramsFor(slugAndId) });
  const children = (element.props as { children: ReactElement<RouteProps> }).children;

  return children;
}

async function runRoute(slugAndId: string) {
  const child = routeChild(slugAndId);
  const Component = child.type as (props: RouteProps) => Promise<ReactElement>;

  return Component(child.props);
}

const NOT_FOUND_TITLE = "Event not found \u2014 LiveTickets";

describe("EventDetailRoute", () => {
  beforeEach(() => {
    loadEventDetail.mockReset();
    notFoundMock.mockClear();
    redirectMock.mockClear();
  });

  it("calls notFound and skips the loader for an unparseable segment", async () => {
    await expect(runRoute("not-a-valid-segment")).rejects.toBe(notFoundError);

    expect(notFoundMock).toHaveBeenCalledTimes(1);
    expect(loadEventDetail).not.toHaveBeenCalled();
  });

  it("calls notFound when the loader reports a missing event", async () => {
    loadEventDetail.mockResolvedValue({ status: "not_found" });

    await expect(runRoute(`${eventDetail.slug}-${eventDetail.id}`)).rejects.toBe(notFoundError);

    expect(loadEventDetail).toHaveBeenCalledWith(eventDetail.id);
    expect(notFoundMock).toHaveBeenCalledTimes(1);
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("redirects a mismatched slug to the canonical event href", async () => {
    const detail = makeEventDetail({ slug: "canonical-slug" });

    loadEventDetail.mockResolvedValue({ status: "ready", data: detail });

    await expect(runRoute(`stale-slug-${detail.id}`)).rejects.toBe(redirectError);

    expect(redirectMock).toHaveBeenCalledWith(eventHref(detail.slug, detail.id));
    expect(notFoundMock).not.toHaveBeenCalled();
  });

  it("redirects an id-only segment to the canonical event href", async () => {
    const detail = makeEventDetail({ slug: "canonical-slug" });

    loadEventDetail.mockResolvedValue({ status: "ready", data: detail });

    await expect(runRoute(detail.id)).rejects.toBe(redirectError);

    expect(redirectMock).toHaveBeenCalledWith(eventHref(detail.slug, detail.id));
  });

  it("renders the detail page when the URL slug already matches", async () => {
    loadEventDetail.mockResolvedValue({ status: "ready", data: eventDetail });

    const content = await runRoute(`${eventDetail.slug}-${eventDetail.id}`);

    render(content);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(eventDetail.title);
    expect(loadEventDetail).toHaveBeenCalledWith(eventDetail.id);
    expect(notFoundMock).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("streams the skeleton as the route fallback", () => {
    const element = EventDetailRoute({ params: paramsFor("anything") });

    expect(element.type).toBe(Suspense);

    const fallback = (element.props as { fallback: ReactElement }).fallback;
    const { container } = render(fallback);

    expect(container.querySelector('[data-slot="event-detail-skeleton"]')).not.toBeNull();
  });
});

describe("generateMetadata", () => {
  beforeEach(() => {
    loadEventDetail.mockReset();
    notFoundMock.mockClear();
    redirectMock.mockClear();
  });

  it("returns the not-found title for an unparseable segment without loading", async () => {
    await expect(generateMetadata({ params: paramsFor("not-a-valid-segment") })).resolves.toEqual({
      title: NOT_FOUND_TITLE,
    });

    expect(loadEventDetail).not.toHaveBeenCalled();
  });

  it("returns the not-found title when the event is missing", async () => {
    loadEventDetail.mockResolvedValue({ status: "not_found" });

    await expect(
      generateMetadata({ params: paramsFor(`${eventDetail.slug}-${eventDetail.id}`) }),
    ).resolves.toEqual({ title: NOT_FOUND_TITLE });

    expect(loadEventDetail).toHaveBeenCalledWith(eventDetail.id);
  });

  it("returns the event title and meta description when ready", async () => {
    const detail = makeEventDetail({ description: "A short show." });

    loadEventDetail.mockResolvedValue({ status: "ready", data: detail });

    await expect(
      generateMetadata({ params: paramsFor(`${detail.slug}-${detail.id}`) }),
    ).resolves.toEqual({
      title: `${detail.title} \u2014 LiveTickets`,
      description: "A short show.",
    });

    expect(loadEventDetail).toHaveBeenCalledWith(detail.id);
  });
});
