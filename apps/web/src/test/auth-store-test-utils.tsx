import type { ReactNode } from "react";
import { render, type RenderResult } from "@testing-library/react";
import type { UserResponse } from "@ticket-booking/types";

import { guestSession } from "@/lib/auth/session-state";
import { AuthStoreContext, type AuthStoreApi } from "@/providers/auth-store-provider";
import { type AuthState, createAuthStore } from "@/store/auth-store";

type TestAuthStoreOptions = {
  /** Convenience shorthand: a non-null user means an authenticated session. */
  user?: UserResponse | null;
  /** Explicit initial session, e.g. `unknownSession` for hydration tests. */
  session?: AuthState;
};

function initialStateFrom(
  options: TestAuthStoreOptions | UserResponse | null | undefined,
): AuthState {
  if (!options) {
    return guestSession;
  }

  if ("session" in options) {
    return options.session ?? guestSession;
  }

  if ("user" in options) {
    return options.user ? { status: "authenticated", user: options.user } : guestSession;
  }

  // Bare `UserResponse` call sites (as opposed to an options object).
  if ("id" in options && "email" in options) {
    return { status: "authenticated", user: options };
  }

  return guestSession;
}

/** A fresh per-test store; vitest runs with `isolate: false`. */
export function createTestAuthStore(
  options: TestAuthStoreOptions | UserResponse | null = null,
): AuthStoreApi {
  return createAuthStore(initialStateFrom(options));
}

export function renderWithAuthStore(
  ui: ReactNode,
  options: { store?: AuthStoreApi; user?: UserResponse | null; session?: AuthState } = {},
): RenderResult & { store: AuthStoreApi } {
  const store =
    options.store ??
    createTestAuthStore(
      options.session !== undefined ? { session: options.session } : { user: options.user ?? null },
    );

  return {
    ...render(<AuthStoreContext.Provider value={store}>{ui}</AuthStoreContext.Provider>),
    store,
  };
}
