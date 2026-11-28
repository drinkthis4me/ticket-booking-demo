import { FetchError } from "ofetch";
import { ZodError } from "zod";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fullCatalog } from "@/test/fixtures/catalog";

const { catalogRequest, cacheLife, cacheTag } = vi.hoisted(() => ({
  catalogRequest: vi.fn(),
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));

vi.mock("next/cache", () => ({ cacheLife, cacheTag }));

vi.mock("@/lib/api/http", () => ({ apiRequest: catalogRequest }));

import { loadHomeCatalog } from "./catalog-loader";

function fetchErrorWithStatus(status: number): FetchError {
  const error = new FetchError(`Request failed with ${status}`);

  Object.defineProperty(error, "response", {
    configurable: true,
    value: { status },
  });

  return error;
}

describe("loadHomeCatalog", () => {
  beforeEach(() => {
    catalogRequest.mockReset();
    cacheLife.mockReset();
    cacheTag.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the parsed catalog when the request succeeds", async () => {
    catalogRequest.mockResolvedValue({ ...fullCatalog, unexpected: "should be stripped" });

    const result = await loadHomeCatalog();

    expect(result).toEqual({ status: "ready", data: fullCatalog });
    expect(catalogRequest).toHaveBeenCalledTimes(1);
    expect(catalogRequest).toHaveBeenCalledWith("/catalog");
    expect(cacheLife.mock.calls).toEqual([["hours"]]);
    expect(cacheTag.mock.calls).toEqual([["home-catalog"]]);

    if (result.status !== "ready") {
      throw new Error("Expected a ready catalog result");
    }

    expect(result.data).not.toHaveProperty("unexpected");
  });

  it("returns an unavailable result and logs a 5XX fetch failure", async () => {
    const error = fetchErrorWithStatus(503);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    catalogRequest.mockRejectedValue(error);

    await expect(loadHomeCatalog()).resolves.toEqual({
      status: "unavailable",
      message: "Catalog is temporarily unavailable.",
    });
    expect(consoleError).toHaveBeenCalledWith("[loadHomeCatalog] Failed to load home catalog.");
    expect(catalogRequest).toHaveBeenCalledTimes(1);
    expect(cacheLife.mock.calls).toEqual([["hours"], ["seconds"]]);
    expect(cacheTag.mock.calls).toEqual([["home-catalog"]]);
  });

  it("rethrows a 401 FetchError instead of converting it to the fallback", async () => {
    const error = fetchErrorWithStatus(401);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    catalogRequest.mockRejectedValue(error);

    await expect(loadHomeCatalog()).rejects.toBe(error);
    expect(consoleError).not.toHaveBeenCalled();
    expect(cacheLife.mock.calls).toEqual([["hours"]]);
    expect(cacheTag.mock.calls).toEqual([["home-catalog"]]);
  });

  it("rethrows unexpected failures, including schema and control-flow errors", async () => {
    const error = new Error("network down");
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    catalogRequest.mockRejectedValue(error);
    await expect(loadHomeCatalog()).rejects.toBe(error);

    catalogRequest.mockResolvedValue({ ...fullCatalog, categories: "not-an-array" });
    await expect(loadHomeCatalog()).rejects.toBeInstanceOf(ZodError);

    // A control-flow-style error must be rethrown untouched too; no redirect
    // digest is needed to exercise that guard.
    const controlFlowError = new Error("control flow sentinel");

    catalogRequest.mockRejectedValue(controlFlowError);
    await expect(loadHomeCatalog()).rejects.toBe(controlFlowError);

    expect(consoleError).not.toHaveBeenCalled();
    expect(cacheLife.mock.calls).toEqual([["hours"], ["hours"], ["hours"]]);
    expect(cacheTag.mock.calls).toEqual([["home-catalog"], ["home-catalog"], ["home-catalog"]]);
  });
});
