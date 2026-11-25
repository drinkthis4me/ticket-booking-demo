"use client";

import type { ErrorInfo } from "next/error";
import { catchError } from "next/error";

import { AuthHydrator } from "@/features/auth/components/auth-hydrator";
import { guestSession } from "@/lib/auth/session-state";

/**
 * Session hydration is not user-visible: if `/me` fails while the shell is
 * still rendering, keep the page usable and seed the client store as a
 * confirmed guest.
 */
function SessionHydrationFallback(_props: Record<string, unknown>, _errorInfo: ErrorInfo) {
  return <AuthHydrator session={guestSession} />;
}

export const SessionErrorBoundary = catchError(SessionHydrationFallback);
