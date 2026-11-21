import { describe, expect, it } from "vitest";

import { GET } from "./route";

describe("GET /api/auth/session/clear", () => {
  it("deletes the session cookie and redirects to sign in", () => {
    const response = GET(new Request("http://localhost:3000/api/auth/session/clear"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/sign-in");
    expect(response.headers.get("cache-control")).toBe("no-store");

    const setCookie = response.headers.get("set-cookie") ?? "";

    expect(setCookie).toContain("__Host-sid=");
    expect(setCookie).toMatch(/Max-Age=0|Expires=Thu, 01 Jan 1970/);
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("Path=/");
  });
});
