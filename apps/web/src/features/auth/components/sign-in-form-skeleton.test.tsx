import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SignInFormSkeleton } from "./sign-in-form-skeleton";

describe("SignInFormSkeleton", () => {
  it("exposes its own slot and reserves two labeled fields", () => {
    const { container } = render(<SignInFormSkeleton />);
    const skeleton = container.querySelector('[data-slot="sign-in-form-skeleton"]');
    const fields = skeleton?.querySelector(".flex.flex-col.gap-6");

    expect(skeleton).not.toBeNull();
    expect(container.querySelectorAll("[data-slot]")).toHaveLength(1);
    expect(skeleton?.className).toContain("mt-6");
    expect(skeleton?.getAttribute("aria-busy")).toBe("true");
    expect(skeleton?.getAttribute("aria-hidden")).toBe("true");

    expect(fields?.children).toHaveLength(2);
    expect(within(fields as HTMLElement).getByText("Email")).toBeTruthy();
    expect(within(fields as HTMLElement).getByText("Password")).toBeTruthy();

    const placeholders = fields?.querySelectorAll(".h-12.w-full");

    expect(placeholders).toHaveLength(2);
    placeholders?.forEach((placeholder) => {
      expect(placeholder.tagName).toBe("DIV");
      expect(placeholder.className).toContain("bg-concrete");
    });
  });

  it("mirrors the submit action and both footer lines", () => {
    render(<SignInFormSkeleton />);

    const action = screen.getByText("Sign in");
    const forgot = screen.getByText("Forgot password?");
    const signUp = screen.getByText("New to LiveTickets? Create an account.");

    expect(action.className).toContain("mt-8");
    expect(action.className).toContain("h-12");
    expect(action.className).toContain("md:w-auto");

    expect(forgot.className).toContain("type-small");
    expect(signUp.className).toContain("type-small");
    expect(forgot.parentElement?.className).toContain("mt-6");
    expect(forgot.parentElement?.className).toContain("gap-y-6");
    expect(forgot.parentElement?.children).toHaveLength(2);
    expect(screen.queryByText(/Use at least 8 characters/)).toBeNull();
  });

  it("has no interactive controls or motion", () => {
    const { container } = render(<SignInFormSkeleton />);

    expect(
      container.querySelector(
        "button, input, textarea, select, a, form, [role='button'], [tabindex]",
      ),
    ).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(container.innerHTML).not.toMatch(/animate|shimmer|gradient|spin/);
  });
});
