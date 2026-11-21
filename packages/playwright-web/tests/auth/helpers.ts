import {
  expect,
  type APIRequest,
  type APIRequestContext,
  type BrowserContext,
  type Page,
} from "@playwright/test";

export const TEST_PASSWORD = "tickets123";
export const SESSION_COOKIE_NAME = "__Host-sid";

function isolatedIp(): string {
  return `203.0.113.${1 + Math.floor(Math.random() * 254)}`;
}

/**
 * Next hydrates after `load`, and React can overwrite a value typed before
 * hydration. Re-fill until the controlled input keeps it.
 */
export async function fillField(page: Page, label: string, value: string): Promise<void> {
  const field = page.getByLabel(label, { exact: true });

  await expect
    .poll(async () => {
      await field.fill(value);

      return field.inputValue();
    })
    .toBe(value);
}

const API_BASE_URL = (process.env.API_URL ?? "http://localhost:3001").replace(/\/$/, "");

/** Parallel runs and retries must never land on an address used by another test. */
export function uniqueEmail(label: string): string {
  return `e2e-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

/**
 * Seed a known user through the API so sign-in tests start signed out and do
 * not depend on the sign-up screen. Each request carries its own forwarded IP
 * so fixture setup does not share the UI tests' auth rate-limit bucket.
 */
export async function createAccount(
  request: APIRequestContext,
  email: string,
  password: string = TEST_PASSWORD,
): Promise<void> {
  const response = await request.post(`${API_BASE_URL}/api/v1/auth/sign-up`, {
    data: { email, password },
    headers: { "X-Forwarded-For": isolatedIp() },
  });

  if (!response.ok()) {
    throw new Error(`Account setup failed (${response.status()}): ${await response.text()}`);
  }
}

/**
 * Create a fresh user, sign in through the API, and install the issued session
 * cookie in the browser context. Keeps session tests independent of the
 * sign-in screen and its shared rate-limit bucket.
 */
export async function signInViaApi(
  request: APIRequest,
  context: BrowserContext,
): Promise<{ email: string }> {
  const email = uniqueEmail("session");
  const api = await request.newContext();
  let cookies: Awaited<ReturnType<APIRequestContext["storageState"]>>["cookies"] = [];

  try {
    await createAccount(api, email);

    const response = await api.post(`${API_BASE_URL}/api/v1/auth/sign-in`, {
      data: { email, password: TEST_PASSWORD },
      headers: { "X-Forwarded-For": isolatedIp() },
    });

    if (!response.ok()) {
      throw new Error(`Sign-in setup failed (${response.status()}): ${await response.text()}`);
    }

    cookies = (await api.storageState()).cookies.filter(
      (cookie) => cookie.name === SESSION_COOKIE_NAME,
    );
  } finally {
    await api.dispose();
  }

  if (cookies.length === 0) {
    throw new Error("Sign-in setup did not issue a session cookie");
  }

  // WebKit will not store a Secure cookie injected over http://localhost, while
  // Chromium enforces Secure for the __Host- prefix. The token is unchanged.
  const isWebKit = context.browser()?.browserType().name() === "webkit";

  await context.addCookies(
    isWebKit ? cookies.map((cookie) => ({ ...cookie, secure: false })) : cookies,
  );

  return { email };
}

/**
 * Revoke the session on the server while leaving the browser's cookie in
 * place, which is the state the web app treats as stale.
 */
export async function revokeSession(request: APIRequest, sessionValue: string) {
  const api = await request.newContext();

  try {
    const response = await api.post(`${API_BASE_URL}/api/v1/auth/sign-out`, {
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=${sessionValue}`,
        "X-Forwarded-For": isolatedIp(),
      },
    });

    if (!response.ok()) {
      throw new Error(`Sign-out setup failed (${response.status()}): ${await response.text()}`);
    }
  } finally {
    await api.dispose();
  }
}
