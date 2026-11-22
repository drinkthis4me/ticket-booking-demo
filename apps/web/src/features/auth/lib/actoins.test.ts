import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SignInResponse } from "@ticket-booking/types";

const { cookieStore, requestHeaders, fetchMock } = vi.hoisted(() => ({
  cookieStore: {
    get: vi.fn(),
    getAll: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
    has: vi.fn(),
  },
  requestHeaders: { get: vi.fn() },
  fetchMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => cookieStore,
  headers: async () => requestHeaders,
}));

import { forgotPasswordAction, signInAction, signOutAction, signUpAction } from "./actions";
import {
  initialForgotPasswordActionState,
  initialSignInActionState,
  initialSignUpActionState,
} from "@/features/auth/lib/auth-action-state";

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
    fetchMock.mockReset();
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

  it("signs in through the API with normalized data and forwards the session cookie", async () => {
    fetchMock.mockResolvedValue(
      apiResponse(signedInUser, {
        setCookies: [
          "__Host-sid=new-session; Max-Age=86400; Path=/; HttpOnly; Secure; SameSite=Lax",
        ],
      }),
    );

    const result = await signInAction(
      initialSignInActionState,
      formData({ email: " James@Example.com ", password: "tickets123" }),
    );

    expect(result).toEqual({ status: "success", message: null, user: signedInUser });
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
      message: "Invalid email or password",
    });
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

  it("signs out and copies the API's cookie deletion back to the browser", async () => {
    fetchMock.mockResolvedValue(
      apiResponse(null, {
        status: 204,
        setCookies: ["__Host-sid=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax"],
      }),
    );

    await expect(signOutAction()).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3001/api/v1/auth/sign-out",
      expect.objectContaining({ method: "POST" }),
    );
    expect(cookieStore.set).toHaveBeenCalledWith(
      expect.objectContaining({ name: "__Host-sid", value: "", maxAge: 0 }),
    );
  });

  it("clears the session cookie even when the sign-out request fails", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));

    await expect(signOutAction()).resolves.toBeUndefined();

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
  });
});
