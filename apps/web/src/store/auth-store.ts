"use client";

import { create } from "zustand";
import { devtools } from "zustand/middleware";

import {
  type AuthSession,
  type ConfirmedSession,
  guestSession,
  unknownSession,
} from "@/lib/auth/session-state";

export type { AuthSession, ConfirmedSession } from "@/lib/auth/session-state";

export type AuthState = AuthSession;

export type AuthActions = {
  /** Mirror the session confirmed by the server; never infer it locally. */
  setSession: (session: ConfirmedSession) => void;
  /** Clear for immediate feedback; the server action confirms it on navigation. */
  signOut: () => void;
};

export type AuthStore = AuthState & AuthActions;

export const defaultInitState: AuthState = unknownSession;

export function createAuthStore(initState: AuthState = defaultInitState) {
  return create<AuthStore>()(
    devtools(
      (set) => ({
        ...initState,
        setSession: (session) => set(session),
        signOut: () => set(guestSession),
      }),
      { name: "auth-store-dev" },
    ),
  );
}
