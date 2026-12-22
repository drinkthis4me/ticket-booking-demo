import { readWebSource } from "@/test/source";

import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithAuthStore } from "@/test/auth-store-test-utils";

const { guestOnly } = vi.hoisted(() => ({ guestOnly: vi.fn() }));

vi.mock("@/lib/auth/data-access-layer", () => ({ guestOnly, resolveSession: vi.fn() }));
vi.mock("@/features/auth/lib/actions", () => ({ signUpAction: vi.fn() }));

import SignUpPage from "./page";

describe("SignUpPage", () => {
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
    const page = await SignUpPage({ searchParams: Promise.resolve({}) });

    renderWithAuthStore(page);

    expect(guestOnly).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { name: "Create an account" })).toBeTruthy();
    expect(
      screen.getByText("One account keeps every ticket and order in the same place."),
    ).toBeTruthy();
    expect(document.querySelector('[data-slot="sign-up-form-skeleton"]')).not.toBeNull();
    expect(document.querySelectorAll('[data-slot$="-form-skeleton"]')).toHaveLength(1);
    expect(screen.queryByText(/^Loading/)).toBeNull();
  });

  it("imports and wires only the sign-up skeleton as the Suspense fallback", () => {
    const source = readWebSource("src/app/(auth)/sign-up/page.tsx");

    expect(source).toContain(
      'import { SignUpFormSkeleton } from "@/features/auth/components/sign-up-form-skeleton"',
    );
    expect(source).toContain("<Suspense fallback={<SignUpFormSkeleton />}>");
    expect(source).toContain("await guestOnly()");
    expect(source).not.toMatch(/SignInFormSkeleton|ForgotPasswordFormSkeleton/);
    expect(source).not.toMatch(/Loading(?:…|\.\.\.)?/);
  });
});
