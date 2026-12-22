import { readWebSource } from "@/test/source";

import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithAuthStore } from "@/test/auth-store-test-utils";

const { guestOnly } = vi.hoisted(() => ({ guestOnly: vi.fn() }));

vi.mock("@/lib/auth/data-access-layer", () => ({ guestOnly, resolveSession: vi.fn() }));
vi.mock("@/features/auth/lib/actions", () => ({ signInAction: vi.fn() }));

import SignInPage from "./page";

describe("SignInPage", () => {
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
    const page = await SignInPage({ searchParams: Promise.resolve({}) });

    renderWithAuthStore(page);

    expect(guestOnly).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeTruthy();
    expect(screen.getByText("Use the email address you book with.")).toBeTruthy();
    expect(document.querySelector('[data-slot="sign-in-form-skeleton"]')).not.toBeNull();
    expect(document.querySelectorAll('[data-slot$="-form-skeleton"]')).toHaveLength(1);
    expect(screen.queryByText(/^Loading/)).toBeNull();
  });

  it("imports and wires only the sign-in skeleton as the Suspense fallback", () => {
    const source = readWebSource("src/app/(auth)/sign-in/page.tsx");

    expect(source).toContain(
      'import { SignInFormSkeleton } from "@/features/auth/components/sign-in-form-skeleton"',
    );
    expect(source).toContain("<Suspense fallback={<SignInFormSkeleton />}>");
    expect(source).toContain("await guestOnly()");
    expect(source).not.toMatch(/SignUpFormSkeleton|ForgotPasswordFormSkeleton/);
    expect(source).not.toMatch(/Loading(?:…|\.\.\.)?/);
  });
});
