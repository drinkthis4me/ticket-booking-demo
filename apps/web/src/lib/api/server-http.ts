import { cookies, headers } from "next/headers";

import { ApiError, messageFromBody } from "./http";

/**
 * Server-side counterpart to `apiRequest`. Server Actions cannot use the
 * browser's cookie jar or Next's `/api` rewrite, so this helper builds an
 * absolute API URL, forwards the incoming session cookies, and copies any
 * `Set-Cookie` values from the API back onto the Next response.
 */

type ApiSchema<T> = {
  safeParse: (data: unknown) => { success: true; data: T } | { success: false };
};

type ServerApiRequestOptions<T> = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  schema?: ApiSchema<T>;
};

type OutgoingCookie = {
  name: string;
  value: string;
  path?: string;
  domain?: string;
  expires?: Date;
  maxAge?: number;
  secure?: boolean;
  httpOnly?: boolean;
  sameSite?: "lax" | "strict" | "none";
};

function apiBaseUrl(): string {
  return (process.env.API_URL ?? "http://localhost:3001").replace(/\/$/, "");
}

function parseSetCookie(header: string): OutgoingCookie | null {
  const [nameValue, ...attributes] = header.split(";").map((part) => part.trim());
  const separator = nameValue?.indexOf("=") ?? -1;

  if (!nameValue || separator < 1) {
    return null;
  }

  const cookie: OutgoingCookie = {
    name: nameValue.slice(0, separator).trim(),
    // An empty value is how the API deletes the session cookie.
    value: nameValue.slice(separator + 1).trim(),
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
        cookie.domain = value;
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

async function copyResponseCookies(response: Response): Promise<void> {
  const responseHeaders = response.headers as Headers & { getSetCookie?: () => string[] };
  const setCookies =
    typeof responseHeaders.getSetCookie === "function"
      ? responseHeaders.getSetCookie()
      : [responseHeaders.get("set-cookie")].filter((value): value is string => Boolean(value));

  if (setCookies.length === 0) {
    return;
  }

  const cookieStore = await cookies();

  for (const header of setCookies) {
    const cookie = parseSetCookie(header);

    if (cookie) {
      cookieStore.set(cookie);
    }
  }
}

export async function serverApiRequest<T>(
  path: string,
  options: ServerApiRequestOptions<T> = {},
): Promise<T> {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  const cookieHeader = cookieStore
    .getAll()
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join("; ");
  const origin = requestHeaders.get("origin");
  const secFetchSite = requestHeaders.get("sec-fetch-site");

  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl()}/api/v1${path}`, {
      method: options.method ?? "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
        ...(origin ? { Origin: origin } : {}),
        ...(secFetchSite ? { "Sec-Fetch-Site": secFetchSite } : {}),
        ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, "Unable to reach the server. Please try again.");
  }

  await copyResponseCookies(response);

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);

    throw new ApiError(response.status, messageFromBody(body, response.status));
  }

  if (!options.schema) {
    return undefined as T;
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  const parsed = options.schema.safeParse(payload);

  if (!parsed.success) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return parsed.data;
}
