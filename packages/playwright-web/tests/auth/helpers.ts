import type { APIRequest, APIRequestContext, BrowserContext } from "@playwright/test";

export const TEST_PASSWORD = "tickets123";
export const SESSION_COOKIE_NAME = "__Host-sid";

/**
 * Pool of pre-seeded, verified accounts used for API-driven sign-ins.
 * Keep the count, password and email format in sync with
 * `apps/server/prisma/e2e-accounts.ts`.
 */
export const E2E_ACCOUNT_COUNT = 24;

export function e2eAccountEmail(index: number): string {
  return `e2e-${String(index + 1).padStart(2, "0")}@test.org`;
}

function isolatedIp(): string {
  return `203.0.113.${1 + Math.floor(Math.random() * 254)}`;
}

const API_BASE_URL = (process.env.API_URL ?? "http://localhost:3001").replace(/\/$/, "");

/** Parallel runs and retries must never land on an address used by another test. */
export function uniqueEmail(label: string): string {
  return `e2e-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

export function isWebKit(context: BrowserContext): boolean {
  return context.browser()?.browserType().name() === "webkit";
}

/**
 * WebKit stores a `Secure` cookie from an http://localhost response but never
 * sends it back over plain HTTP, so the app sees every request as a guest.
 * Chromium treats localhost as a secure origin and sends it. Re-apply the same
 * token without `Secure` so WebKit behaves like Chromium in local e2e runs.
 */
export async function makeSessionCookieVisibleToWebKit(context: BrowserContext): Promise<void> {
  if (!isWebKit(context)) return;

  const cookies = (await context.cookies()).filter((cookie) => cookie.name === SESSION_COOKIE_NAME);

  if (cookies.length === 0) return;

  await context.addCookies(cookies.map((cookie) => ({ ...cookie, secure: false })));
}

let signInSequence = 0;
const usedAccountIndexes = new Set<number>();

/**
 * Spread sign-ins over the seeded pool so neither the per-account (5 minute)
 * nor the per-IP (1 minute) throttle accumulates between tests or runs. The
 * one-second bucket separates consecutive suite runs; the per-process sequence
 * and worker index separate concurrent sign-ins within a run.
 */
function nextE2eAccountIndex(workerIndex: number): number {
  const start = Math.floor(Date.now() / 1_000) + workerIndex + signInSequence;
  signInSequence += 1;

  for (let offset = 0; offset < E2E_ACCOUNT_COUNT; offset += 1) {
    const index = (start + offset) % E2E_ACCOUNT_COUNT;

    if (!usedAccountIndexes.has(index)) {
      usedAccountIndexes.add(index);
      return index;
    }
  }

  usedAccountIndexes.clear();
  return nextE2eAccountIndex(workerIndex);
}

/**
 * Sign in as one of the pre-seeded accounts through the API and install the
 * issued session cookie in the browser context. Keeps session tests independent
 * of the sign-in screen's shared rate-limit bucket.
 */
export async function signInViaApi(
  request: APIRequest,
  context: BrowserContext,
  workerIndex: number,
): Promise<{ email: string }> {
  const email = e2eAccountEmail(nextE2eAccountIndex(workerIndex));
  const api = await request.newContext();
  let cookies: Awaited<ReturnType<APIRequestContext["storageState"]>>["cookies"] = [];

  try {
    const response = await api.post(`${API_BASE_URL}/api/v1/auth/sign-in`, {
      data: { email, password: TEST_PASSWORD },
      headers: { "X-Forwarded-For": isolatedIp() },
    });

    if (!response.ok()) {
      throw new Error(
        `Sign-in setup failed for ${email} (${response.status()}): ${await response.text()}`,
      );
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

  await context.addCookies(
    isWebKit(context) ? cookies.map((cookie) => ({ ...cookie, secure: false })) : cookies,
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
