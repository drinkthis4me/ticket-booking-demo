import "server-only";
import { cookies, headers } from "next/headers";
import { ofetch } from "ofetch";

type OutgoingCookie = {
  name: string;
  value: string;
  expires?: Date;
  maxAge?: number;
  domain?: string;
  path?: string;
  secure?: boolean;
  httpOnly?: boolean;
  sameSite?: "lax" | "strict" | "none";
};

function parseSetCookie(header: string): OutgoingCookie | null {
  // raw header looks like: "access_token=abc; Path=/; HttpOnly; SameSite=Lax; Max-Age=900"
  const [nameValue, ...attributes] = header.split(";").map((part) => part.trim());
  const eqIndex = nameValue?.indexOf("=") ?? -1;

  if (!nameValue || eqIndex < 1) {
    return null;
  }

  const cookie: OutgoingCookie = {
    name: nameValue.slice(0, eqIndex).trim(),
    // An empty value is how the API deletes the session cookie.
    value: decodeURIComponent(nameValue.slice(eqIndex + 1).trim()),
  };

  for (const attribute of attributes) {
    const equals = attribute.indexOf("=");
    const key = (equals === -1 ? attribute : attribute.slice(0, equals)).trim().toLowerCase();
    const value = equals === -1 ? "" : attribute.slice(equals + 1).trim();

    switch (key) {
      case "path":
        cookie.path = value || "/";
        break;
      case "domain":
        // No `domain` attribute for `__Host-` cookie
        if (!cookie.name.startsWith("__Host-")) {
          cookie.domain = value;
        }
        break;
      case "expires": {
        const expires = new Date(value);

        if (!Number.isNaN(expires.valueOf())) {
          cookie.expires = expires;
        }
        break;
      }
      case "max-age": {
        const maxAge = Number(value);

        if (Number.isFinite(maxAge)) {
          cookie.maxAge = maxAge;
        }
        break;
      }
      case "secure":
        cookie.secure = true;
        break;
      case "httponly":
        cookie.httpOnly = true;
        break;
      case "samesite": {
        const sameSite = value.toLowerCase();

        if (sameSite === "lax" || sameSite === "strict" || sameSite === "none") {
          cookie.sameSite = sameSite;
        }
        break;
      }
    }
  }

  return cookie.name ? cookie : null;
}

/**
 * Copies any `Set-Cookie` values from the API back onto the Next response.
 */
export async function applySetCookieFromResponse(response: Response): Promise<void> {
  const setCookies = response.headers.getSetCookie?.() ?? [];

  if (setCookies.length === 0) return;

  const cookieStore = await cookies();

  for (const header of setCookies) {
    const cookie = parseSetCookie(header);

    if (cookie) {
      cookieStore.set(cookie);
    }
  }
}

function apiBaseUrl(): string {
  const url = (process.env.API_URL ?? "http://localhost:3001").replace(/\/$/, "");

  return `${url}/api/v1`;
}

/**
 * Server-side counterpart to `apiRequest`. Server Actions cannot use the
 * browser's cookie jar or Next's `/api` rewrite, so this helper builds an
 * absolute API URL and forwards the incoming session cookies.
 */
export const serverApiRequest = ofetch.create({
  baseURL: apiBaseUrl(),
  cache: "no-store",
  async onRequest({ options }) {
    const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
    const outgoingHeaders = new Headers(options.headers);
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");
    const origin = requestHeaders.get("origin");
    const secFetchSite = requestHeaders.get("sec-fetch-site");

    if (cookieHeader && !outgoingHeaders.has("cookie")) {
      outgoingHeaders.set("cookie", cookieHeader);
    }
    if (origin && !outgoingHeaders.has("origin")) {
      outgoingHeaders.set("origin", origin);
    }
    if (secFetchSite && !outgoingHeaders.has("sec-fetch-site")) {
      outgoingHeaders.set("sec-fetch-site", secFetchSite);
    }

    options.headers = outgoingHeaders;
  },
});
