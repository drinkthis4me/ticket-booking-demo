import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/session";
import type { NextRequest } from "next/server";

const PROTECTED_ROUTES = ["/my-tickets", "/settings"];

export const config = {
  matcher: ["/my-tickets", "/settings"],
};

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSessionCookie = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (PROTECTED_ROUTES.some((r) => pathname.startsWith(r)) && !hasSessionCookie) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  // Guest-only routes are guarded in server components via guestOnly()
  return NextResponse.next();
}
