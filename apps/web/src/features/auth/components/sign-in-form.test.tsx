import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { push, actionMock } = vi.hoisted(() => ({ push: vi.fn(), actionMock: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

import type { SignInResponse } from "@ticket-booking/types";

import type { SignInAction } from "@/features/auth/lib/auth-action-state";
import { routes } from "@/lib/routes";
import { useAuthStore } from "@/store/auth-store";

import { SignInForm } from "./sign-in-form";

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

const action = actionMock as unknown as SignInAction;

describe("SignInForm", () => {
  beforeEach(() => {
    push.mockReset();
    actionMock.mockReset();
    actionMock.mockResolvedValue({ status: "success", message: null, user: signedInUser });
    useAuthStore.setState({ user: null });
  });

  it("renders the fields and account links", () => {
    render(<SignInForm action={action} />);

    expect(screen.getByLabelText("Email")).toBeTruthy();
    expect(screen.getByLabelText("Password")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Forgot password?" }).getAttribute("href")).toBe(
      routes.forgotPassword,
    );
    expect(screen.getByRole("link", { name: "Create an account" }).getAttribute("href")).toBe(
      routes.signUp,
    );
  });

  it("validates a field on blur", async () => {
    render(<SignInForm action={action} />);

    const email = screen.getByLabelText("Email");

    fireEvent.change(email, { target: { value: "not-an-email" } });
    fireEvent.blur(email);

    expect(
      await screen.findByText("Enter a valid email address, like name@example.com."),
    ).toBeTruthy();
  });

  it("shows an error summary and moves focus to it on submit", async () => {
    render(<SignInForm action={action} />);

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    const summary = await screen.findByRole("alert");

    expect(summary.textContent).toContain("Enter your email address.");
    expect(summary.textContent).toContain("Enter your password.");
    await waitFor(() => expect(document.activeElement).toBe(summary));
    expect(actionMock).not.toHaveBeenCalled();
  });

  it("signs in from the action result and stores the full user", async () => {
    render(<SignInForm action={action} />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: " James@Example.com " },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "tickets123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith(routes.home));

    const formData = actionMock.mock.calls[0]?.[1] as FormData | undefined;

    expect(formData?.get("email")).toBe("James@Example.com");
    expect(formData?.get("password")).toBe("tickets123");
    expect(useAuthStore.getState().user).toEqual(signedInUser);
  });

  it("surfaces an action error without signing in", async () => {
    actionMock.mockResolvedValueOnce({
      status: "error",
      message: "Invalid email or password",
    });

    render(<SignInForm action={action} />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "james@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "tickets123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect((await screen.findByRole("alert")).textContent).toContain("Invalid email or password");
    expect(useAuthStore.getState().user).toBeNull();
    expect(push).not.toHaveBeenCalled();
  });
});
