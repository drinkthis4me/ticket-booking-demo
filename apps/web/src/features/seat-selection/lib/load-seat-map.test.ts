import { FetchError } from "ofetch";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { seatMap } from "@/test/fixtures/seat-map";

const { apiRequest } = vi.hoisted(() => ({
  apiRequest: vi.fn(),
}));

vi.mock("@/lib/api/http", () => ({ apiRequest }));

import { loadSeatMap } from "./load-seat-map";

function fetchError(status: number, code?: string): FetchError {
  const error = new FetchError(`Request failed with ${status}`);
  Object.defineProperty(error, "response", {
    configurable: true,
    value: { status, _data: code ? { code } : undefined },
  });
  return error;
}

describe("loadSeatMap", () => {
  beforeEach(() => {
    apiRequest.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns parsed seat map data for a successful response", async () => {
    apiRequest.mockResolvedValue({ ...seatMap, unexpected: "strip me" });

    const result = await loadSeatMap(seatMap.eventId);

    expect(result).toEqual({ status: "ready", data: seatMap });
    expect(apiRequest).toHaveBeenCalledTimes(1);
    expect(apiRequest).toHaveBeenCalledWith(`/events/${seatMap.eventId}/seat-map`, {
      cache: "no-store",
    });

    if (result.status !== "ready") throw new Error("Expected ready result");
    expect(result.data).not.toHaveProperty("unexpected");
  });

  it("returns an error when the payload is schema-invalid", async () => {
    apiRequest.mockResolvedValue({ ...seatMap, eventId: "not-a-uuid" });

    await expect(loadSeatMap(seatMap.eventId)).resolves.toEqual({
      status: "error",
      message: "Unexpected return from server.",
    });
  });

  it("returns not_found for a 404 response", async () => {
    apiRequest.mockRejectedValue(fetchError(404));

    await expect(loadSeatMap(seatMap.eventId)).resolves.toEqual({ status: "not_found" });
  });

  it("returns not_found when the API reports EVENT_NOT_FOUND", async () => {
    apiRequest.mockRejectedValue(fetchError(400, "EVENT_NOT_FOUND"));

    await expect(loadSeatMap(seatMap.eventId)).resolves.toEqual({ status: "not_found" });
  });

  it("returns an unavailable message for a 409 conflict code", async () => {
    apiRequest.mockRejectedValue(fetchError(409, "SALES_NOT_STARTED"));

    await expect(loadSeatMap(seatMap.eventId)).resolves.toEqual({
      status: "unavailable",
      message: "Ticket sales have not started yet.",
    });
  });

  it("returns an unavailable message for a 503 service code", async () => {
    apiRequest.mockRejectedValue(fetchError(503, "SERVICE_UNAVAILABLE"));

    await expect(loadSeatMap(seatMap.eventId)).resolves.toEqual({
      status: "unavailable",
      message: "Seat availability is temporarily unavailable. Please try again.",
    });
  });

  it("falls back to a generic unavailable message for unknown mapped statuses", async () => {
    apiRequest.mockRejectedValue(fetchError(500));

    await expect(loadSeatMap(seatMap.eventId)).resolves.toEqual({
      status: "unavailable",
      message: "Seat selection is not available right now.",
    });
  });

  it("returns a generic error for unexpected failures", async () => {
    apiRequest.mockRejectedValue(new Error("network down"));

    await expect(loadSeatMap(seatMap.eventId)).resolves.toEqual({
      status: "error",
      message: "We couldn’t load the seat map.",
    });
  });
});
