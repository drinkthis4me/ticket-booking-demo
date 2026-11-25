import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SignUpFormSkeleton } from "./sign-up-form-skeleton";

describe("SignUpFormSkeleton", () => {
  it("exposes its own slot and reserves three labeled fields", () => {
    const { container } = render(<SignUpFormSkeleton />);
    const skeleton = container.querySelector('[data-slot="sign-up-form-skeleton"]');
    const fields = skeleton?.querySelector(".flex.flex-col.gap-6");

    expect(skeleton).not.toBeNull();
    expect(container.querySelectorAll("[data-slot]")).toHaveLength(1);
    expect(skeleton?.className).toContain("mt-6");
    expect(skeleton?.getAttribute("aria-busy")).toBe("true");
    expect(skeleton?.getAttribute("aria-hidden")).toBe("true");

    expect(fields?.children).toHaveLength(3);
    expect(within(fields as HTMLElement).getByText("Email")).toBeTruthy();
    expect(within(fields as HTMLElement).getByText("Password")).toBeTruthy();
    expect(within(fields as HTMLElement).getByText("Confirm password")).toBeTruthy();

    const placeholders = fields?.querySelectorAll(".h-12.w-full");

    expect(placeholders).toHaveLength(3);
    placeholders?.forEach((placeholder) => {
      expect(placeholder.tagName).toBe("DIV");
      expect(placeholder.className).toContain("bg-concrete");
    });
  });

  it("mirrors the password hint, action, and both footer lines", () => {
    render(<SignUpFormSkeleton />);

    const hint = screen.getByText("Use at least 8 characters.");
    const action = screen.getByText("Create account");
    const legal = screen.getByText(
      "By creating an account you agree to the Terms and Privacy Policy.",
    );
    const signIn = screen.getByText("Already have an account? Sign in.");

    expect(hint.className).toContain("mt-1");
    expect(action.className).toContain("mt-8");
    expect(action.className).toContain("h-12");
    expect(action.className).toContain("md:w-auto");
    expect(legal.className).toContain("mt-6");
    expect(signIn.className).toContain("mt-4");
    expect(screen.getByText("Email").parentElement?.children).toHaveLength(2);
    expect(screen.getByText("Password").parentElement?.children).toHaveLength(3);
    expect(screen.getByText("Confirm password").parentElement?.children).toHaveLength(2);
  });

  it("has no interactive controls or motion", () => {
    const { container } = render(<SignUpFormSkeleton />);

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
