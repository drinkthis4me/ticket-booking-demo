import { FetchError } from "ofetch";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { guestSession } from "@/lib/auth/session-state";
import { signedInUser } from "@/test/fixtures/catalog";

const { cookieStore, serverApiRequest } = vi.hoisted(() => ({
  cookieStore: { has: vi.fn() },
  serverApiRequest: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => cookieStore,
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

vi.mock("../api/server-http", () => ({ serverApiRequest }));

import { resolveSession } from "./data-access-layer";

function abortedFetchError(): FetchError {
  const cause = new Error("The operation was aborted");

  cause.name = "AbortError";

  return new FetchError("aborted", { cause });
}

function fetchErrorWithStatus(status: number): FetchError {
  const error = new FetchError(`Request failed with ${status}`);

  Object.defineProperty(error, "response", {
    configurable: true,
    value: { status },
  });

  return error;
}

describe("resolveSession", () => {
  beforeEach(() => {
    cookieStore.has.mockReset();
    serverApiRequest.mockReset();
    cookieStore.has.mockReturnValue(true);
  });

  it("returns an authenticated session when /me confirms a user", async () => {
    serverApiRequest.mockResolvedValue(signedInUser);

    await expect(resolveSession()).resolves.toEqual({
      status: "authenticated",
      user: signedInUser,
    });
    expect(serverApiRequest).toHaveBeenCalledWith("/me");
  });

  it("treats an aborted /me request as a missing session", async () => {
    serverApiRequest.mockRejectedValue(abortedFetchError());

    await expect(resolveSession()).resolves.toEqual(guestSession);
    expect(serverApiRequest).toHaveBeenCalledWith("/me");
  });

  it("treats a 401 /me response as a stale session without rethrowing", async () => {
    serverApiRequest.mockRejectedValue(fetchErrorWithStatus(401));

    await expect(resolveSession()).resolves.toEqual(guestSession);
    expect(serverApiRequest).toHaveBeenCalledWith("/me");
  });

  it("rethrows a non-401 FetchError from /me", async () => {
    const error = fetchErrorWithStatus(503);

    serverApiRequest.mockRejectedValue(error);

    await expect(resolveSession()).rejects.toBe(error);
  });

  it("rethrows a plain Error from /me", async () => {
    const error = new Error("network down");

    serverApiRequest.mockRejectedValue(error);

    await expect(resolveSession()).rejects.toBe(error);
  });

  it("does not call the API when the session cookie is absent", async () => {
    cookieStore.has.mockReturnValue(false);

    await expect(resolveSession()).resolves.toEqual(guestSession);
    expect(cookieStore.has).toHaveBeenCalledWith("__Host-sid");
    expect(serverApiRequest).not.toHaveBeenCalled();
  });
});
