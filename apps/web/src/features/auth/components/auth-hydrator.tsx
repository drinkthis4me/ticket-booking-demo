"use client";

import { useEffect } from "react";

import type { ConfirmedSession } from "@/lib/auth/session-state";
import { useAuthStore } from "@/providers/auth-store-provider";

/**
 * Mirrors the session the server confirmed via `/me` into the client store.
 * Rendering starts as `unknown` on both server and client, so there is no
 * hydration mismatch; the store settles on the real session right after mount
 * and follows every later server-confirmed change.
 */
export function AuthHydrator({ session }: { session: ConfirmedSession }) {
  const setSession = useAuthStore((state) => state.setSession);

  useEffect(() => {
    setSession(session);
  }, [setSession, session]);

  return null;
}
