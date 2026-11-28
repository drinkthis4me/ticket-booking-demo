import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ConfirmedSession } from "@/lib/auth/session-state";

import { guestSession } from "@/lib/auth/session-state";
import { signedInUser } from "@/test/fixtures/catalog";
import { renderWithAuthStore } from "@/test/auth-store-test-utils";

const { resolveSession } = vi.hoisted(() => ({ resolveSession: vi.fn() }));

vi.mock("@/lib/auth/data-access-layer", () => ({ resolveSession, guestOnly: vi.fn() }));

import { SessionHydrator } from "./session-hydrator";

const authenticatedSession: ConfirmedSession = { status: "authenticated", user: signedInUser };

describe("SessionHydrator", () => {
  beforeEach(() => {
    resolveSession.mockReset();
  });

  it("passes the server-confirmed authenticated session to the store", async () => {
    resolveSession.mockResolvedValue(authenticatedSession);

    const { store } = renderWithAuthStore(await SessionHydrator());

    expect(resolveSession).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(store.getState().status).toBe("authenticated"));
    expect(store.getState().user).toEqual(signedInUser);
  });

  it("clears a stale client user when the server reports a guest", async () => {
    resolveSession.mockResolvedValue(guestSession);

    const { store } = renderWithAuthStore(await SessionHydrator(), { user: signedInUser });

    expect(resolveSession).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(store.getState().status).toBe("guest"));
    expect(store.getState().user).toBeNull();
  });
});
