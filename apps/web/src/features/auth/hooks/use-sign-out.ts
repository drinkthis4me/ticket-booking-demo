"use client";

import { startTransition } from "react";

import { signOutAction } from "@/features/auth/lib/actions";
import { useAuthStore } from "@/providers/auth-store-provider";

/**
 * Calls the sign-out Server Action and mirrors it locally for immediate
 * feedback. The action expires the cookie and owns the navigation; the
 * destination's session hydration confirms the signed-out state.
 */
export function useSignOut() {
  const clearAuthStore = useAuthStore((state) => state.signOut);

  return function handleSignOut() {
    startTransition(async () => {
      try {
        await signOutAction();
      } catch {
        // The endpoint is idempotent; local sign-out should still complete.
      } finally {
        clearAuthStore();
      }
    });
  };
}
