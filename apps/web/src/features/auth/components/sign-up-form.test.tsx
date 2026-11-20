import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { push, actionMock } = vi.hoisted(() => ({ push: vi.fn(), actionMock: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

import type { SignUpAction } from "@/features/auth/lib/auth-action-state";
import { routes } from "@/lib/routes";
import { useAuthStore } from "@/store/auth-store";

import { SignUpForm } from "./sign-up-form";

const action = actionMock as unknown as SignUpAction;

describe("SignUpForm", () => {
  beforeEach(() => {
    push.mockReset();
    actionMock.mockReset();
    actionMock.mockResolvedValue({
      status: "success",
      message: null,
      email: "james@example.com",
    });
    useAuthStore.setState({ user: null });
  });

  it("renders the three fields and the terms links", () => {
    render(<SignUpForm action={action} />);

    expect(screen.getByLabelText("Email")).toBeTruthy();
    expect(screen.getByLabelText("Password")).toBeTruthy();
    expect(screen.getByLabelText("Confirm password")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Terms" }).getAttribute("href")).toBe(routes.terms);
    expect(screen.getByRole("link", { name: "Privacy Policy" }).getAttribute("href")).toBe(
      routes.privacy,
    );
  });

  it("reports mismatched passwords in the error summary without calling the action", async () => {
    render(<SignUpForm action={action} />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "james@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "tickets123" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "tickets124" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect((await screen.findByRole("alert")).textContent).toContain("Passwords do not match.");
    expect(actionMock).not.toHaveBeenCalled();
  });

  it("shows confirmation only after a successful sign-up", async () => {
    render(<SignUpForm action={action} />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: " James@Example.com " },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "tickets123" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "tickets123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Check your email to verify your account.")).toBeTruthy();
    expect(screen.getByText(/We sent a verification link to james@example.com/)).toBeTruthy();

    const formData = actionMock.mock.calls[0]?.[1] as FormData | undefined;

    expect(formData?.get("email")).toBe("James@Example.com");
    expect(formData?.get("password")).toBe("tickets123");
    expect(formData?.get("confirmPassword")).toBe("tickets123");
    expect(push).not.toHaveBeenCalled();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("surfaces an action error", async () => {
    actionMock.mockResolvedValueOnce({
      status: "error",
      message: "An account with that email already exists",
    });

    render(<SignUpForm action={action} />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "james@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "tickets123" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "tickets123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "An account with that email already exists",
    );
    expect(push).not.toHaveBeenCalled();
    expect(useAuthStore.getState().user).toBeNull();
  });
});
