import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/session";
import type { NextRequest } from "next/server";

const PROTECTED_ROUTES = ["/my-tickets", "/settings"];
const GUEST_ONLY_ROUTES = ["/sign-in", "/sign-up", "/forgot-password"];

export const config = {
  matcher: ["/sign-in", "/sign-up", "/forgot-password", "/my-tickets", "/settings"],
};

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSessionCookie = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (PROTECTED_ROUTES.some((r) => pathname.startsWith(r)) && !hasSessionCookie) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  if (GUEST_ONLY_ROUTES.some((r) => pathname.startsWith(r)) && hasSessionCookie) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}
