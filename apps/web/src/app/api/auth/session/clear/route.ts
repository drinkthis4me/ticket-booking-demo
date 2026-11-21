import { NextResponse } from "next/server";

import { routes } from "@/lib/routes";
import { SESSION_COOKIE_NAME } from "@/lib/session";

/**
 * Removes a stale session cookie and returns to sign-in. The DAL redirects here
 * when a session cookie is present but `/me` reports 401; a Route Handler is
 * required because cookies can only be deleted where response headers can be
 * set. The following sign-in render seeds the store with the signed-out user.
 */
export function GET(request: Request) {
  const response = NextResponse.redirect(new URL(routes.signIn, request.url));

  // `__Host-` cookies are only accepted from Secure responses, so the deletion
  // must carry the same prefix requirements as the original Set-Cookie.
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    path: "/",
    secure: true,
    httpOnly: true,
    sameSite: "lax",
    maxAge: 0,
    expires: new Date(0),
  });
  response.headers.set("Cache-Control", "no-store");

  return response;
}
