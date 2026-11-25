import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SignInAction } from "@/features/auth/lib/auth-action-state";
import { routes } from "@/lib/routes";
import { renderWithAuthStore } from "@/test/auth-store-test-utils";

const { actionMock } = vi.hoisted(() => ({ actionMock: vi.fn() }));

import { SignInForm } from "./sign-in-form";

const action = actionMock as unknown as SignInAction;

describe("SignInForm", () => {
  beforeEach(() => {
    actionMock.mockReset();
    actionMock.mockResolvedValue({ status: "idle", message: null });
  });

  it("renders the fields and account links", () => {
    renderWithAuthStore(<SignInForm action={action} />);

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
    renderWithAuthStore(<SignInForm action={action} />);

    const email = screen.getByLabelText("Email");

    fireEvent.change(email, { target: { value: "not-an-email" } });
    fireEvent.blur(email);

    expect(
      await screen.findByText("Enter a valid email address, like name@example.com."),
    ).toBeTruthy();
  });

  it("shows an error summary and moves focus to it on submit", async () => {
    renderWithAuthStore(<SignInForm action={action} />);

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    const summary = await screen.findByRole("alert");

    expect(summary.textContent).toContain("Enter your email address.");
    expect(summary.textContent).toContain("Enter your password.");
    await waitFor(() => expect(document.activeElement).toBe(summary));
    expect(actionMock).not.toHaveBeenCalled();
  });

  it("submits through the action without navigating or changing the session itself", async () => {
    const { store } = renderWithAuthStore(<SignInForm action={action} />);
    const pathBeforeSubmit = window.location.pathname;

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: " James@Example.com " },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "tickets123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(actionMock).toHaveBeenCalledTimes(1));

    const formData = actionMock.mock.calls[0]?.[1] as FormData | undefined;

    expect(formData?.get("email")).toBe("James@Example.com");
    expect(formData?.get("password")).toBe("tickets123");
    expect(window.location.pathname).toBe(pathBeforeSubmit);
    expect(store.getState().status).toBe("guest");
    expect(store.getState().user).toBeNull();
  });

  it("surfaces an action error without signing in", async () => {
    actionMock.mockResolvedValueOnce({
      status: "error",
      message: "Invalid email or password",
    });

    const { store } = renderWithAuthStore(<SignInForm action={action} />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "james@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "tickets123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect((await screen.findByRole("alert")).textContent).toContain("Invalid email or password");
    expect(store.getState().status).toBe("guest");
    expect(store.getState().user).toBeNull();
  });
});
