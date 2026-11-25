import { screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { signedInUser } from "@/test/fixtures/catalog";
import { renderWithAuthStore } from "@/test/auth-store-test-utils";

import { SessionErrorBoundary } from "./session-error-boundary";

function BrokenChild(): never {
  throw new Error("session /me failed");
}

describe("SessionErrorBoundary", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("passes healthy children through without clearing the session", () => {
    const { store } = renderWithAuthStore(
      <SessionErrorBoundary>
        <p>Session healthy</p>
      </SessionErrorBoundary>,
      { user: signedInUser },
    );

    expect(screen.getByText("Session healthy")).toBeTruthy();
    expect(store.getState().status).toBe("authenticated");
    expect(store.getState().user).toEqual(signedInUser);
  });

  it("sets a confirmed guest session when the session read throws", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const { store } = renderWithAuthStore(
      <SessionErrorBoundary>
        <BrokenChild />
      </SessionErrorBoundary>,
      { user: signedInUser },
    );

    await waitFor(() => expect(store.getState().status).toBe("guest"));
    expect(store.getState().user).toBeNull();
    expect(consoleError).toHaveBeenCalled();
  });
});
