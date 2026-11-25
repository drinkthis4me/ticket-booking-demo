import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { FetchError } from "ofetch";
import type { UserResponse } from "@ticket-booking/types";
import { type ConfirmedSession, guestSession } from "@/lib/auth/session-state";
import { routes } from "@/lib/routes";
import { SESSION_COOKIE_NAME } from "@/lib/session";
import { serverApiRequest } from "../api/server-http";
import { isRedirectError } from "next/dist/client/components/redirect-error";

type SessionResult =
  | { status: "authenticated"; user: UserResponse }
  | { status: "missing"; user: null }
  | { status: "stale"; user: null };

function isUnauthorizedError(err: unknown): boolean {
  return err instanceof FetchError && err.response?.status === 401;
}

function isAbortError(err: unknown): boolean {
  const cause = err instanceof FetchError ? err.cause : err;

  return cause instanceof Error && cause.name === "AbortError";
}

async function hasSessionCookie(): Promise<boolean> {
  const cookieStore = await cookies();

  return cookieStore.has(SESSION_COOKIE_NAME);
}

const inspectSession = cache(async (): Promise<SessionResult> => {
  if (!(await hasSessionCookie())) {
    return { status: "missing", user: null };
  }

  try {
    const user = await serverApiRequest<UserResponse>(`/me`);

    return { status: "authenticated", user };
  } catch (err) {
    if (isAbortError(err)) {
      return { status: "missing", user: null };
    }

    if (isUnauthorizedError(err)) {
      return { status: "stale", user: null };
    }

    throw err;
  }
});

/**
 * Inspect session and return the server-confirmed state.
 *
 * The result is explicit about guests so the client store never has to guess
 * whether a `null` user means "signed out" or "not resolved yet".
 */
export const resolveSession = cache(async (): Promise<ConfirmedSession> => {
  const res = await inspectSession();

  if (res.status === "authenticated") {
    return { status: "authenticated", user: res.user };
  }

  return guestSession;
});

/**
 * Visitor guard: kick unauthenticated visitor to sign-in page
 *
 * Server-confirmed session, including stale-cookie cleanup.
 *
 * A session cookie without a live `/me` user is stale: hand the request to the
 * clear-session Route Handler so the cookie is removed in a response header,
 * then let the redirect back to sign-in seed the store with the signed-out
 * state. Server Components cannot delete cookies themselves.
 */
export async function userOnly(): Promise<UserResponse | void> {
  try {
    const res = await inspectSession();

    // Call route handler for stale session:
    // - Request sign-out to Nestjs server
    // - Delete session cookie
    // - Redirect to `/sign-in`
    if (res.status === "stale") {
      redirect(routes.clearSession);
    }

    if (!res.user) {
      redirect(routes.signIn);
    }

    return res.user;
  } catch (err) {
    if (isRedirectError(err)) {
      throw err;
    }

    console.error("[userOnly] session check failed.");
  }
}

/**
 * Guest-only guard: kick already-signed-in user to home page
 */
export async function guestOnly(): Promise<void> {
  try {
    const res = await inspectSession();

    if (res.status === "authenticated") {
      redirect(routes.home);
    }
  } catch (err) {
    if (isRedirectError(err)) {
      throw err;
    }

    console.error("[guestOnly] session check failed.");
  }
}
