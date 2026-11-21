"use client";

import type { UserResponse } from "@ticket-booking/types";
import { create } from "zustand";
import { devtools } from "zustand/middleware";

type AuthState = {
  user: UserResponse | null;
  /** Mirror the server-confirmed session, including the signed-out case. */
  setUser: (user: UserResponse | null) => void;
  signIn: (user: UserResponse) => void;
  signOut: () => void;
};

/**
 * Client mirror of the session. The server owns the cookie and is the source
 * of truth: `AuthHydrator` seeds this store from `/me` on every fresh page
 * load. Nothing is persisted in browser storage, so a missing or expired
 * cookie always resolves to a signed-out store.
 */
export const useAuthStore = create<AuthState>()(
  devtools(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      signIn: (user) => set({ user }),
      signOut: () => set({ user: null }),
    }),
    { name: "auth-store-dev" },
  ),
);
