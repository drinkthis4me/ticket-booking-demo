import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SignInResponse } from "@ticket-booking/types";

const {
  cookieStore,
  requestHeaders,
  fetchMock,
  redirectMock,
  redirectType,
  pushRedirectSentinel,
  replaceRedirectSentinel,
} = vi.hoisted(() => {
  const redirectType = { push: "push", replace: "replace" };
  // Plain sentinels with no `NEXT_REDIRECT` digest. If `redirect()` is ever
  // moved back inside an action's try/catch, these are swallowed as ordinary
  // errors and the action resolves with an error state instead of rejecting.
  const pushRedirectSentinel = new Error("redirect sentinel: push");
  const replaceRedirectSentinel = new Error("redirect sentinel: replace");

  return {
    cookieStore: {
      get: vi.fn(),
      getAll: vi.fn(),
      set: vi.fn(),
      delete: vi.fn(),
      has: vi.fn(),
    },
    requestHeaders: { get: vi.fn() },
    fetchMock: vi.fn(),
    redirectMock: vi.fn((_path: string, type: string) => {
      throw type === redirectType.replace ? replaceRedirectSentinel : pushRedirectSentinel;
    }),
    redirectType,
    pushRedirectSentinel,
    replaceRedirectSentinel,
  };
});

vi.mock("next/headers", () => ({
  cookies: async () => cookieStore,
  headers: async () => requestHeaders,
}));

vi.mock("next/navigation", () => ({ redirect: redirectMock, RedirectType: redirectType }));

import { forgotPasswordAction, signInAction, signOutAction, signUpAction } from "./actions";
import {
  initialForgotPasswordActionState,
  initialSignInActionState,
  initialSignUpActionState,
} from "@/features/auth/lib/auth-action-state";
import { routes } from "@/lib/routes";

const signedInUser: SignInResponse = {
  id: "user-1",
  email: "james@example.com",
  emailVerified: false,
  name: null,
  role: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  mfaRequired: false,
};

function formData(values: Record<string, string>): FormData {
  const data = new FormData();

  for (const [name, value] of Object.entries(values)) {
    data.set(name, value);
  }

  return data;
}

function apiResponse(
  body: unknown,
  { status = 200, setCookies = [] }: { status?: number; setCookies?: string[] } = {},
): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    // ofetch only parses responses that expose a body.
    body: JSON.stringify(body),
    text: async () => JSON.stringify(body),
    json: async () => body,
    headers: {
      get: (name: string) => (name.toLowerCase() === "set-cookie" ? setCookies.join(", ") : null),
      getSetCookie: () => setCookies,
    },
  } as unknown as Response;
}

describe("auth Server Actions", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockReset();
    redirectMock.mockClear();
    cookieStore.getAll.mockReset();
    cookieStore.set.mockReset();
    requestHeaders.get.mockReset();
    cookieStore.getAll.mockReturnValue([{ name: "__Host-sid", value: "existing-session" }]);
    requestHeaders.get.mockImplementation((name: string) => {
      if (name === "origin") return "http://localhost:3000";
      if (name === "sec-fetch-site") return "same-origin";
      return null;
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("signs in through the API, forwards the cookie, and redirects without a success state", async () => {
    fetchMock.mockResolvedValue(
      apiResponse(signedInUser, {
        setCookies: [
          "__Host-sid=new-session; Max-Age=86400; Path=/; HttpOnly; Secure; SameSite=Lax",
        ],
      }),
    );

    // Rejecting with the exact sentinel proves `redirect()` ran outside the
    // try/catch: a redirect inside it would be caught and returned as an error
    // state (or rethrown only via a digest-based framework check).
    await expect(
      signInAction(
        initialSignInActionState,
        formData({ email: " James@Example.com ", password: "tickets123" }),
      ),
    ).rejects.toBe(pushRedirectSentinel);

    expect(redirectMock).toHaveBeenCalledTimes(1);
    expect(redirectMock).toHaveBeenCalledWith(routes.home, redirectType.push);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3001/api/v1/auth/sign-in",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ email: "james@example.com", password: "tickets123" }),
      }),
    );

    const outgoingHeaders = fetchMock.mock.calls[0]![1].headers as Headers;

    expect(outgoingHeaders.get("cookie")).toBe("__Host-sid=existing-session");
    expect(outgoingHeaders.get("origin")).toBe("http://localhost:3000");
    expect(outgoingHeaders.get("sec-fetch-site")).toBe("same-origin");
    expect(cookieStore.set).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "__Host-sid",
        value: "new-session",
        maxAge: 86400,
        path: "/",
        httpOnly: true,
        secure: true,
        sameSite: "lax",
      }),
    );
  });

  it("returns an error message when sign-in is rejected", async () => {
    fetchMock.mockResolvedValue(
      apiResponse({ message: "Invalid email or password" }, { status: 401 }),
    );

    const result = await signInAction(
      initialSignInActionState,
      formData({ email: "james@example.com", password: "wrong" }),
    );

    expect(result).toEqual({
      status: "error",
      message: "Invalid email or password. Please check your details and try again.",
    });
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("returns an error message for a failed sign-in request without redirecting", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));

    const result = await signInAction(
      initialSignInActionState,
      formData({ email: "james@example.com", password: "tickets123" }),
    );

    expect(result).toEqual({
      status: "error",
      message: "Couldn't reach the server. Please check your internet connection and try again.",
    });
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("signs up without signing the client in or returning anything but the email", async () => {
    fetchMock.mockResolvedValue(apiResponse({ email: "james@example.com" }));

    const result = await signUpAction(
      initialSignUpActionState,
      formData({
        email: " James@Example.com ",
        password: "tickets123",
        confirmPassword: "tickets123",
      }),
    );

    expect(result).toEqual({ status: "success", message: null, email: "james@example.com" });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3001/api/v1/auth/sign-up",
      expect.objectContaining({
        body: JSON.stringify({ email: "james@example.com", password: "tickets123" }),
      }),
    );
  });

  it("rejects a mismatched password confirmation before calling the API", async () => {
    const result = await signUpAction(
      initialSignUpActionState,
      formData({
        email: "james@example.com",
        password: "tickets123",
        confirmPassword: "tickets124",
      }),
    );

    expect(result).toEqual({ status: "error", message: "Passwords do not match." });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("requests a password reset through the API", async () => {
    fetchMock.mockResolvedValue(apiResponse(null, { status: 202 }));

    const result = await forgotPasswordAction(
      initialForgotPasswordActionState,
      formData({ email: " James@Example.com " }),
    );

    expect(result).toEqual({ status: "success", message: null, email: "james@example.com" });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3001/api/v1/auth/password-reset/request",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ email: "james@example.com" }),
      }),
    );
  });

  it("signs out, expires the cookie, and redirects home with replace", async () => {
    fetchMock.mockResolvedValue(
      apiResponse(null, {
        status: 204,
        setCookies: ["__Host-sid=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax"],
      }),
    );

    // The redirect runs after try/catch/finally, so its sentinel escapes
    // untouched instead of being logged as a sign-out failure.
    await expect(signOutAction()).rejects.toBe(replaceRedirectSentinel);

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3001/api/v1/auth/sign-out",
      expect.objectContaining({ method: "POST" }),
    );
    expect(cookieStore.set).toHaveBeenCalledWith(
      expect.objectContaining({ name: "__Host-sid", value: "", maxAge: 0 }),
    );
    expect(redirectMock).toHaveBeenCalledTimes(1);
    expect(redirectMock).toHaveBeenCalledWith(routes.home, redirectType.replace);
  });

  it("expires the cookie and redirects even when the sign-out request fails", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));

    // The failed API call is swallowed by the catch, but the redirect after
    // the finally still throws its sentinel through to the caller.
    await expect(signOutAction()).rejects.toBe(replaceRedirectSentinel);

    expect(cookieStore.set).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "__Host-sid",
        value: "",
        path: "/",
        secure: true,
        httpOnly: true,
        sameSite: "lax",
        maxAge: 0,
      }),
    );
    expect(redirectMock).toHaveBeenCalledTimes(1);
    expect(redirectMock).toHaveBeenCalledWith(routes.home, redirectType.replace);
  });
});
