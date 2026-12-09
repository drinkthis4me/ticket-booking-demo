import { FetchError } from "ofetch";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { apiRequest } = vi.hoisted(() => ({
  apiRequest: vi.fn(),
}));

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return { ...actual, cache: <T extends (...args: unknown[]) => unknown>(fn: T) => fn };
});

vi.mock("@/lib/api/http", () => ({ apiRequest }));

import { loadEventInventory } from "./load-event-inventory";

const eventInventory = {
  eventId: "3f3a9a1e-6c2d-4f8b-9a12-7d5e0b2c4f60",
  currencyCode: "USD",
  sections: [
    {
      id: "f1000000-0000-4000-8000-000000000000",
      name: "Orchestra",
      priceMinor: 6400,
      capacity: 500,
      availability: "available" as const,
    },
  ],
  asOf: "2027-03-13T18:00:00Z",
};

function fetchErrorWithStatus(status: number): FetchError {
  const error = new FetchError(`Request failed with ${status}`);

  Object.defineProperty(error, "response", {
    configurable: true,
    value: { status },
  });

  return error;
}

describe("loadEventInventory", () => {
  beforeEach(() => {
    apiRequest.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns parsed inventory for a successful response", async () => {
    apiRequest.mockResolvedValue({ ...eventInventory, unexpected: "should be stripped" });

    const result = await loadEventInventory(eventInventory.eventId);

    expect(result).toEqual({ status: "ready", data: eventInventory });
    expect(apiRequest).toHaveBeenCalledTimes(1);
    expect(apiRequest).toHaveBeenCalledWith(`/events/${eventInventory.eventId}/inventory`, {
      cache: "no-store",
    });

    if (result.status !== "ready") {
      throw new Error("Expected a ready inventory result");
    }

    expect(result.data).not.toHaveProperty("unexpected");
  });

  it("returns an error when the payload is invalid", async () => {
    apiRequest.mockResolvedValue({ ...eventInventory, sections: "not-an-array" });

    await expect(loadEventInventory(eventInventory.eventId)).resolves.toEqual({
      status: "error",
      message: "Unexpected response from server.",
    });
  });

  it("returns not_found for a 404 response", async () => {
    apiRequest.mockRejectedValue(fetchErrorWithStatus(404));

    await expect(loadEventInventory(eventInventory.eventId)).resolves.toEqual({
      status: "not_found",
    });
  });

  it("returns an error for a non-404 fetch failure", async () => {
    apiRequest.mockRejectedValue(fetchErrorWithStatus(500));

    await expect(loadEventInventory(eventInventory.eventId)).resolves.toEqual({
      status: "error",
      message: "Failed to fetch event inventory.",
    });
  });

  it("returns an error for an unexpected failure", async () => {
    apiRequest.mockRejectedValue(new Error("network down"));

    await expect(loadEventInventory(eventInventory.eventId)).resolves.toEqual({
      status: "error",
      message: "Failed to fetch event inventory.",
    });
  });
});
