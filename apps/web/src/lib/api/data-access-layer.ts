import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { FetchError } from "ofetch";
import type { UserResponse } from "@ticket-booking/types";
import { routes } from "@/lib/routes";
import { SESSION_COOKIE_NAME } from "@/lib/session";
import { serverApiRequest } from "./server-http";

type SessionResult =
  | { status: "authenticated"; user: UserResponse }
  | { status: "missing"; user: null }
  | { status: "stale"; user: null };

function isUnauthorizedError(err: unknown): boolean {
  return err instanceof FetchError && err.response?.status === 401;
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
    if (isUnauthorizedError(err)) {
      return { status: "stale", user: null };
    }
    throw err;
  }
});

/**
 * Server-confirmed session, including stale-cookie cleanup.
 *
 * A session cookie without a live `/me` user is stale: hand the request to the
 * clear-session Route Handler so the cookie is removed in a response header,
 * then let the redirect back to sign-in seed the store with the signed-out
 * state. Server Components cannot delete cookies themselves.
 */
export const resolveSession = cache(async (): Promise<UserResponse | null> => {
  const res = await inspectSession();

  if (res.status === "authenticated") {
    return res.user;
  }

  return null;
});

/**
 * Visitor guard: kick unauthenticated visitor to sign-in page
 */
export async function userOnly(): Promise<UserResponse> {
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
}

/**
 * Guest-only guard: kick already-signed-in user to home page
 */
export async function guestOnly(): Promise<void> {
  const res = await inspectSession();

  if (res.status === "authenticated") {
    redirect(routes.home);
  }
}
