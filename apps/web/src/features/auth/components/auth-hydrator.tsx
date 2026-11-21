"use client";

import { useEffect } from "react";
import type { UserResponse } from "@ticket-booking/types";

import { useAuthStore } from "@/store/auth-store";

/**
 * Seeds the client store with the session the server confirmed via `/me`.
 * Rendering starts signed out on both server and client, so there is no
 * hydration mismatch; the store settles on the real session right after mount.
 */
export function AuthHydrator({ user }: { user: UserResponse | null }) {
  const setUser = useAuthStore((state) => state.setUser);

  useEffect(() => {
    setUser(user);
  }, [setUser, user]);

  return null;
}
