import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { actionMock } = vi.hoisted(() => ({ actionMock: vi.fn() }));

import type { ForgotPasswordAction } from "@/features/auth/lib/auth-action-state";

import { ForgotPasswordForm } from "./forgot-password-form";

const action = actionMock as unknown as ForgotPasswordAction;

describe("ForgotPasswordForm", () => {
  beforeEach(() => {
    actionMock.mockReset();
    actionMock.mockResolvedValue({
      status: "success",
      message: null,
      email: "james@example.com",
    });
  });

  it("submits the email through the action and shows confirmation", async () => {
    render(<ForgotPasswordForm action={action} />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: " James@Example.com " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(
      await screen.findByText("Check your email. The link expires in 30 minutes."),
    ).toBeTruthy();
    expect(screen.getByText(/We sent a reset link to james@example.com/)).toBeTruthy();

    const formData = actionMock.mock.calls[0]?.[1] as FormData | undefined;

    expect(formData?.get("email")).toBe("James@Example.com");
  });

  it("returns to the form from the confirmation", async () => {
    render(<ForgotPasswordForm action={action} />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "james@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    await screen.findByText("Check your email. The link expires in 30 minutes.");

    fireEvent.click(screen.getByRole("button", { name: "Use a different email" }));

    const email = await screen.findByLabelText("Email");

    expect((email as HTMLInputElement).value).toBe("");
    expect(screen.queryByText("Check your email. The link expires in 30 minutes.")).toBeNull();

    fireEvent.change(email, { target: { value: "jane@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(
      await screen.findByText("Check your email. The link expires in 30 minutes."),
    ).toBeTruthy();
    expect(actionMock).toHaveBeenCalledTimes(2);
  });

  it("shows a server error when the action fails", async () => {
    actionMock.mockResolvedValueOnce({
      status: "error",
      message: "Too many requests",
    });

    render(<ForgotPasswordForm action={action} />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "jane@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect((await screen.findByRole("alert")).textContent).toContain("Too many requests");
  });
});
