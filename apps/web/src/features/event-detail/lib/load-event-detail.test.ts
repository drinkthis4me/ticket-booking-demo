import { FetchError } from "ofetch";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { eventDetail } from "@/test/fixtures/event-detail";

const { apiRequest, cacheLife, cacheTag } = vi.hoisted(() => ({
  apiRequest: vi.fn(),
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));

vi.mock("next/cache", () => ({ cacheLife, cacheTag }));
vi.mock("@/lib/api/http", () => ({ apiRequest }));

import { loadEventDetail } from "./load-event-detail";

function fetchErrorWithStatus(status: number): FetchError {
  const error = new FetchError(`Request failed with ${status}`);

  Object.defineProperty(error, "response", {
    configurable: true,
    value: { status },
  });

  return error;
}

describe("loadEventDetail", () => {
  beforeEach(() => {
    apiRequest.mockReset();
    cacheLife.mockReset();
    cacheTag.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the parsed event and caches it for hours under the event tag", async () => {
    apiRequest.mockResolvedValue({ ...eventDetail, unexpected: "should be stripped" });

    const result = await loadEventDetail(eventDetail.id);

    expect(result).toEqual({ status: "ready", data: eventDetail });
    expect(apiRequest).toHaveBeenCalledTimes(1);
    expect(apiRequest).toHaveBeenCalledWith(`/events/${eventDetail.id}`);
    expect(cacheLife.mock.calls).toEqual([["hours"]]);
    expect(cacheTag.mock.calls).toEqual([[`event:${eventDetail.id}`]]);

    if (result.status !== "ready") {
      throw new Error("Expected a ready event result");
    }

    expect(result.data).not.toHaveProperty("unexpected");
  });

  it("returns not_found for a 404 and caches the miss for seconds", async () => {
    apiRequest.mockRejectedValue(fetchErrorWithStatus(404));

    await expect(loadEventDetail(eventDetail.id)).resolves.toEqual({ status: "not_found" });
    expect(apiRequest).toHaveBeenCalledTimes(1);
    expect(cacheLife.mock.calls).toEqual([["hours"], ["seconds"]]);
    expect(cacheTag.mock.calls).toEqual([[`event:${eventDetail.id}`]]);
  });

  it("rethrows a 500 FetchError without falling back to the short-lived miss", async () => {
    const error = fetchErrorWithStatus(500);

    apiRequest.mockRejectedValue(error);

    await expect(loadEventDetail(eventDetail.id)).rejects.toBe(error);
    expect(cacheLife.mock.calls).toEqual([["hours"]]);
    expect(cacheTag.mock.calls).toEqual([[`event:${eventDetail.id}`]]);
  });

  it("rethrows a non-404 FetchError such as 403", async () => {
    const error = fetchErrorWithStatus(403);

    apiRequest.mockRejectedValue(error);

    await expect(loadEventDetail(eventDetail.id)).rejects.toBe(error);
    expect(cacheLife.mock.calls).toEqual([["hours"]]);
    expect(cacheTag.mock.calls).toEqual([[`event:${eventDetail.id}`]]);
  });

  it("returns an error when the payload is invalid instead of caching a miss", async () => {
    apiRequest.mockResolvedValue({ ...eventDetail, id: "not-a-uuid" });

    await expect(loadEventDetail(eventDetail.id)).resolves.toEqual({
      status: "error",
      message: "Unexpected return from server.",
    });
    expect(cacheLife.mock.calls).toEqual([["hours"]]);
    expect(cacheTag.mock.calls).toEqual([[`event:${eventDetail.id}`]]);
  });

  it("rethrows unexpected network failures untouched", async () => {
    const error = new Error("network down");

    apiRequest.mockRejectedValue(error);

    await expect(loadEventDetail(eventDetail.id)).rejects.toBe(error);
    expect(cacheLife.mock.calls).toEqual([["hours"]]);
    expect(cacheTag.mock.calls).toEqual([[`event:${eventDetail.id}`]]);
  });
});
