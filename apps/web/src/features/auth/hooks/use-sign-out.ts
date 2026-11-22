"use client";

import { startTransition } from "react";
import { useRouter } from "next/navigation";
import { signOutAction } from "@/features/auth/lib/actions";
import { routes } from "@/lib/routes";
import { useAuthStore } from "@/store/auth-store";

/**
 * Calls the sign-out Server Action and mirrors it locally. The local state is
 * cleared even if the action fails so a stale user never lingers in the UI.
 */
export function useSignOut() {
  const router = useRouter();
  const clearAuthStore = useAuthStore((state) => state.signOut);

  return function handleSignOut() {
    startTransition(async () => {
      try {
        await signOutAction();
      } catch {
        // The endpoint is idempotent; local sign-out should still complete.
      } finally {
        clearAuthStore();
        router.replace(routes.home);
        router.refresh();
      }
    });
  };
}
