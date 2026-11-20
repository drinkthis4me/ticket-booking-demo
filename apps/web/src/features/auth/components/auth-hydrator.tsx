"use client";

import { useEffect } from "react";

import { useAuthStore } from "@/store/auth-store";

/**
 * Reads the demo session from local storage after hydration. Keeping the
 * server render signed out avoids a hydration mismatch; the header settles on
 * the stored state immediately after mount.
 */
export function AuthHydrator() {
  useEffect(() => {
    void useAuthStore.persist.rehydrate();
  }, []);

  return null;
}
