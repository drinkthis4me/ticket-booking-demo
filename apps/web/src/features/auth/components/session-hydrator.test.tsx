import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ConfirmedSession } from "@/lib/auth/session-state";

import { guestSession } from "@/lib/auth/session-state";
import { signedInUser } from "@/test/fixtures/catalog";
import { renderWithAuthStore } from "@/test/auth-store-test-utils";

vi.mock("@/lib/auth/data-access-layer", () => ({
  resolveSession: vi.fn(),
  guestOnly: vi.fn(),
}));

import { resolveSession } from "@/lib/auth/data-access-layer";
import { SessionHydrator } from "./session-hydrator";

const resolveSessionMock = vi.mocked(resolveSession);
const authenticatedSession: ConfirmedSession = { status: "authenticated", user: signedInUser };

describe("SessionHydrator", () => {
  beforeEach(() => {
    resolveSessionMock.mockReset();
  });

  it("passes the server-confirmed authenticated session to the store", async () => {
    resolveSessionMock.mockResolvedValue(authenticatedSession);

    const { store } = renderWithAuthStore(await SessionHydrator());

    expect(resolveSessionMock).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(store.getState().status).toBe("authenticated"));
    expect(store.getState().user).toEqual(signedInUser);
  });

  it("clears a stale client user when the server reports a guest", async () => {
    resolveSessionMock.mockResolvedValue(guestSession);

    const { store } = renderWithAuthStore(await SessionHydrator(), { user: signedInUser });

    expect(resolveSessionMock).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(store.getState().status).toBe("guest"));
    expect(store.getState().user).toBeNull();
  });
});
