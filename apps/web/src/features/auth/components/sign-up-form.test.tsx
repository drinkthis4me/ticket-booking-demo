import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { actionMock } = vi.hoisted(() => ({ actionMock: vi.fn() }));

vi.mock("@/lib/api/client-http", () => ({
  clientApiRequest: vi.fn(),
}));

import type { SignUpAction } from "@/features/auth/lib/auth-action-state";
import { clientApiRequest } from "@/lib/api/client-http";
import { routes } from "@/lib/routes";
import { renderWithAuthStore } from "@/test/auth-store-test-utils";

import { SignUpForm } from "./sign-up-form";

const action = actionMock as unknown as SignUpAction;

function submitValidForm() {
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
}

describe("SignUpForm", () => {
  beforeEach(() => {
    actionMock.mockReset();
    vi.mocked(clientApiRequest).mockReset();
    actionMock.mockResolvedValue({
      status: "success",
      message: null,
      email: "james@example.com",
    });
    vi.mocked(clientApiRequest).mockResolvedValue(undefined);
  });

  it("renders the three fields and the terms links", () => {
    renderWithAuthStore(<SignUpForm action={action} />);

    expect(screen.getByLabelText("Email")).toBeTruthy();
    expect(screen.getByLabelText("Password")).toBeTruthy();
    expect(screen.getByLabelText("Confirm password")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Terms" }).getAttribute("href")).toBe(routes.terms);
    expect(screen.getByRole("link", { name: "Privacy Policy" }).getAttribute("href")).toBe(
      routes.privacy,
    );
  });

  it("reports mismatched passwords in the error summary without calling the action", async () => {
    renderWithAuthStore(<SignUpForm action={action} />);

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

  it("shows the verification-required message without signing the visitor in", async () => {
    const { store } = renderWithAuthStore(<SignUpForm action={action} />);

    submitValidForm();

    await waitFor(() => expect(actionMock).toHaveBeenCalled());

    const formData = actionMock.mock.calls[0]?.[1] as FormData | undefined;

    expect(formData?.get("email")).toBe("James@Example.com");
    expect(formData?.get("password")).toBe("tickets123");
    expect(formData?.get("confirmPassword")).toBe("tickets123");
    expect((await screen.findByText(/Verify your email to buy tickets/)).textContent).toContain(
      "james@example.com",
    );
    expect(screen.queryByRole("button", { name: "Create account" })).toBeNull();
    expect(store.getState().user).toBeNull();
  });

  it("resends a link to the submitted address, confirms, and starts the cooldown", async () => {
    renderWithAuthStore(<SignUpForm action={action} />);

    submitValidForm();

    const resend = await screen.findByRole("button", { name: "Resend" });

    fireEvent.click(resend);

    await waitFor(() =>
      expect(clientApiRequest).toHaveBeenCalledWith("/auth/email-verification/send", {
        method: "POST",
        body: { email: "james@example.com" },
      }),
    );
    expect(await screen.findByText("Check spam if you don't see it within a minute.")).toBeTruthy();
    expect(resend.textContent).toContain("Resend in");
    expect((resend as HTMLButtonElement).disabled).toBe(true);
  });

  it("keeps resend available when the request fails", async () => {
    vi.mocked(clientApiRequest).mockRejectedValueOnce(new Error("offline"));

    renderWithAuthStore(<SignUpForm action={action} />);

    submitValidForm();

    const resend = await screen.findByRole("button", { name: "Resend" });

    fireEvent.click(resend);

    await waitFor(() => expect(clientApiRequest).toHaveBeenCalledTimes(1));
    expect(screen.queryByText("Check spam if you don't see it within a minute.")).toBeNull();
    expect((screen.getByRole("button", { name: "Resend" }) as HTMLButtonElement).disabled).toBe(
      false,
    );
  });

  it("surfaces an action error", async () => {
    actionMock.mockResolvedValueOnce({
      status: "error",
      message: "An account with that email already exists",
    });

    const { store } = renderWithAuthStore(<SignUpForm action={action} />);

    submitValidForm();

    expect((await screen.findByRole("alert")).textContent).toContain(
      "An account with that email already exists",
    );
    expect(screen.queryByText(/Verify your email to buy tickets/)).toBeNull();
    expect(store.getState().user).toBeNull();
  });
});
