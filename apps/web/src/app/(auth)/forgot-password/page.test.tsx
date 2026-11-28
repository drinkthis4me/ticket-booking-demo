import { readWebSource } from "@/test/source";

import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithAuthStore } from "@/test/auth-store-test-utils";

const { guestOnly } = vi.hoisted(() => ({ guestOnly: vi.fn() }));

vi.mock("@/lib/auth/data-access-layer", () => ({ guestOnly, resolveSession: vi.fn() }));
vi.mock("@/features/auth/lib/actions", () => ({ forgotPasswordAction: vi.fn() }));

import ForgotPasswordPage from "./page";

describe("ForgotPasswordPage", () => {
  beforeEach(() => {
    guestOnly.mockReset();
    // Keep the gate pending so the Suspense boundary stays on its fallback.
    guestOnly.mockImplementation(() => new Promise<void>(() => undefined));
    // React 19 flags async Server Components in RTL's client renderer.
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows its own form skeleton, not generic loading text, while guestOnly is pending", async () => {
    const page = await ForgotPasswordPage();

    renderWithAuthStore(page);

    expect(guestOnly).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { name: "Forgot password" })).toBeTruthy();
    expect(
      screen.getByText(
        "Enter the email address you use for LiveTickets and we’ll send a reset link.",
      ),
    ).toBeTruthy();
    expect(document.querySelector('[data-slot="forgot-password-form-skeleton"]')).not.toBeNull();
    expect(document.querySelectorAll('[data-slot$="-form-skeleton"]')).toHaveLength(1);
    expect(screen.queryByText(/^Loading/)).toBeNull();
  });

  it("imports and wires only the forgot-password skeleton as the Suspense fallback", () => {
    const source = readWebSource("src/app/(auth)/forgot-password/page.tsx");

    expect(source).toContain(
      'import { ForgotPasswordFormSkeleton } from "@/features/auth/components/forgot-password-form-skeleton"',
    );
    expect(source).toContain("<Suspense fallback={<ForgotPasswordFormSkeleton />}>");
    expect(source).toContain("await guestOnly()");
    expect(source).not.toMatch(/SignInFormSkeleton|SignUpFormSkeleton/);
    expect(source).not.toMatch(/Loading(?:…|\.\.\.)?/);
  });
});
