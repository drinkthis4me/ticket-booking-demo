"use client";

import type { SignInResponse } from "@ticket-booking/types";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";

type AuthState = {
  user: SignInResponse | null;
  signIn: (user: SignInResponse) => void;
  signOut: () => void;
};

const serverStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

/**
 * Cross-page user info. The server owns the session cookie; this store only
 * mirrors the signed-in user so the header and other pages can react without
 * an extra round trip. Rehydration is handled by `AuthHydrator`.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      signIn: (user) => set({ user }),
      signOut: () => set({ user: null }),
    }),
    {
      name: "livetickets.auth",
      storage: createJSONStorage(() =>
        typeof window === "undefined" ? serverStorage : localStorage,
      ),
      partialize: (state) => ({ user: state.user }),
      skipHydration: true,
    },
  ),
);
