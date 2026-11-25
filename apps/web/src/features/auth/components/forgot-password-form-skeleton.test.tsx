import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ForgotPasswordFormSkeleton } from "./forgot-password-form-skeleton";

describe("ForgotPasswordFormSkeleton", () => {
  it("exposes its own slot and reserves a single labeled field", () => {
    const { container } = render(<ForgotPasswordFormSkeleton />);
    const skeleton = container.querySelector('[data-slot="forgot-password-form-skeleton"]');
    const fields = skeleton?.querySelector(".flex.flex-col.gap-6");

    expect(skeleton).not.toBeNull();
    expect(container.querySelectorAll("[data-slot]")).toHaveLength(1);
    expect(skeleton?.className).toContain("mt-6");
    expect(skeleton?.getAttribute("aria-busy")).toBe("true");
    expect(skeleton?.getAttribute("aria-hidden")).toBe("true");

    expect(fields?.children).toHaveLength(1);
    expect(within(fields as HTMLElement).getByText("Email")).toBeTruthy();

    const placeholders = fields?.querySelectorAll(".h-12.w-full");

    expect(placeholders).toHaveLength(1);
    expect(placeholders?.[0]?.tagName).toBe("DIV");
    expect(placeholders?.[0]?.className).toContain("bg-concrete");
  });

  it("mirrors the submit action and return line", () => {
    render(<ForgotPasswordFormSkeleton />);

    const action = screen.getByText("Send reset link");
    const footer = screen.getByText("Remembered it? Back to sign in.");

    expect(action.className).toContain("mt-8");
    expect(action.className).toContain("h-12");
    expect(action.className).toContain("md:w-auto");
    expect(footer.className).toContain("type-small");
    expect(footer.className).toContain("mt-6");
    expect(screen.queryByText(/Use at least 8 characters/)).toBeNull();
    expect(screen.queryByText(/Forgot password\?/)).toBeNull();
  });

  it("has no interactive controls or motion", () => {
    const { container } = render(<ForgotPasswordFormSkeleton />);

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
