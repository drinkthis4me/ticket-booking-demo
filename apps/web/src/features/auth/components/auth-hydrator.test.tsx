import { act, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { UserResponse } from "@ticket-booking/types";

import { type ConfirmedSession, guestSession, unknownSession } from "@/lib/auth/session-state";
import { AuthStoreContext, type AuthStoreApi } from "@/providers/auth-store-provider";
import { createTestAuthStore, renderWithAuthStore } from "@/test/auth-store-test-utils";

import { AuthHydrator } from "./auth-hydrator";

const user: UserResponse = {
  id: "user-1",
  email: "james@example.com",
  emailVerified: false,
  name: null,
  role: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const authenticatedSession: ConfirmedSession = { status: "authenticated", user };

/** `rerender` replaces the whole tree, so the store provider must be restored. */
function rerenderWithSession(
  rerender: ReturnType<typeof renderWithAuthStore>["rerender"],
  store: AuthStoreApi,
  session: ConfirmedSession,
) {
  act(() => {
    rerender(
      <AuthStoreContext.Provider value={store}>
        <AuthHydrator session={session} />
      </AuthStoreContext.Provider>,
    );
  });
}

describe("AuthHydrator", () => {
  it("starts unknown and settles on a confirmed guest session", async () => {
    const store = createTestAuthStore({ session: unknownSession });

    expect(store.getState().status).toBe("unknown");
    expect(store.getState().user).toBeNull();

    renderWithAuthStore(<AuthHydrator session={guestSession} />, { store });

    await waitFor(() => expect(store.getState().status).toBe("guest"));
    expect(store.getState().user).toBeNull();
  });

  it("seeds the store from the server-confirmed authenticated session", async () => {
    const { store } = renderWithAuthStore(<AuthHydrator session={authenticatedSession} />);

    await waitFor(() => expect(store.getState().status).toBe("authenticated"));
    expect(store.getState().user).toEqual(user);
  });

  it("clears a stale client user when the server reports a guest", async () => {
    const store = createTestAuthStore({ user });

    expect(store.getState().status).toBe("authenticated");

    renderWithAuthStore(<AuthHydrator session={guestSession} />, { store });

    await waitFor(() => expect(store.getState().status).toBe("guest"));
    expect(store.getState().user).toBeNull();
  });

  it("mirrors an authenticated session confirmed after the initial guest render", async () => {
    const { store, rerender } = renderWithAuthStore(<AuthHydrator session={guestSession} />);

    await waitFor(() => expect(store.getState().status).toBe("guest"));

    rerenderWithSession(rerender, store, authenticatedSession);

    await waitFor(() => expect(store.getState().status).toBe("authenticated"));
    expect(store.getState().user).toEqual(user);
  });

  it("clears the store when the server later reports a guest", async () => {
    const { store, rerender } = renderWithAuthStore(
      <AuthHydrator session={authenticatedSession} />,
    );

    await waitFor(() => expect(store.getState().status).toBe("authenticated"));

    rerenderWithSession(rerender, store, guestSession);

    await waitFor(() => expect(store.getState().status).toBe("guest"));
    expect(store.getState().user).toBeNull();
  });
});
