import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { signOutMock } = vi.hoisted(() => ({
  signOutMock: vi.fn(),
}));

vi.mock("@/features/auth/lib/actions", () => ({
  signOutAction: signOutMock,
}));

import type { SignInResponse } from "@ticket-booking/types";

import { routes } from "@/lib/routes";
import { renderWithAuthStore } from "@/test/auth-store-test-utils";

import { AccountMenu } from "./account-menu";

const signedInUser: SignInResponse = {
  id: "user-1",
  email: "james@example.com",
  emailVerified: false,
  name: null,
  role: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  mfaRequired: false,
};

async function openMenu() {
  const trigger = screen.getByRole("button", { name: "Account" });

  trigger.focus();
  fireEvent.keyDown(trigger, { key: "Enter" });

  return screen.findByRole("menu");
}

describe("AccountMenu", () => {
  beforeEach(() => {
    signOutMock.mockReset();
    signOutMock.mockResolvedValue(undefined);
  });

  it("shows the sign-in link when signed out", () => {
    renderWithAuthStore(<AccountMenu />);

    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe(routes.signIn);
  });

  it("shows the account trigger when signed in", async () => {
    const { store } = renderWithAuthStore(<AccountMenu />, { user: signedInUser });

    expect(screen.getByRole("button", { name: "Account" })).toBeTruthy();
    expect((await openMenu()).textContent).toContain(signedInUser.email);
    expect(store.getState().user).toEqual(signedInUser);
  });

  it("calls the sign-out action and clears the store to guest", async () => {
    const { store } = renderWithAuthStore(<AccountMenu />, { user: signedInUser });
    await openMenu();

    fireEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));

    await waitFor(() => expect(signOutMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(store.getState().status).toBe("guest"));
    expect(store.getState().user).toBeNull();
  });

  it("clears the store to guest even when sign-out fails", async () => {
    signOutMock.mockRejectedValueOnce(new Error("network down"));
    const { store } = renderWithAuthStore(<AccountMenu />, { user: signedInUser });
    await openMenu();

    fireEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));

    await waitFor(() => expect(store.getState().status).toBe("guest"));
    expect(store.getState().user).toBeNull();
  });
});
