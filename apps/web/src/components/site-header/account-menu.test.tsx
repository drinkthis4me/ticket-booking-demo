import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { replaceMock, signOutMock } = vi.hoisted(() => ({
  replaceMock: vi.fn(),
  signOutMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
}));

vi.mock("@/features/auth/lib/actions", () => ({
  signOutAction: signOutMock,
}));

import type { SignInResponse } from "@ticket-booking/types";

import { routes } from "@/lib/routes";
import { useAuthStore } from "@/store/auth-store";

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
    replaceMock.mockReset();
    signOutMock.mockReset();
    signOutMock.mockResolvedValue(undefined);
    useAuthStore.setState({ user: null });
  });

  it("shows the sign-in link when signed out", () => {
    render(<AccountMenu />);

    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe(routes.signIn);
  });

  it("shows the account trigger when signed in", async () => {
    useAuthStore.setState({ user: signedInUser });

    render(<AccountMenu />);

    expect(screen.getByRole("button", { name: "Account" })).toBeTruthy();
    expect((await openMenu()).textContent).toContain(signedInUser.email);
  });

  it("calls the sign-out action, clears local state, and returns home", async () => {
    useAuthStore.setState({ user: signedInUser });

    render(<AccountMenu />);
    await openMenu();

    fireEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));

    await waitFor(() => expect(signOutMock).toHaveBeenCalledTimes(1));
    expect(useAuthStore.getState().user).toBeNull();
    expect(replaceMock).toHaveBeenCalledWith(routes.home);
  });

  it("clears local state even when sign-out fails", async () => {
    signOutMock.mockRejectedValueOnce(new Error("network down"));
    useAuthStore.setState({ user: signedInUser });

    render(<AccountMenu />);
    await openMenu();

    fireEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));

    await waitFor(() => expect(useAuthStore.getState().user).toBeNull());
    expect(replaceMock).toHaveBeenCalledWith(routes.home);
  });
});
