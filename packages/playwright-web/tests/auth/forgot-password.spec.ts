import { expect, test } from "@playwright/test";
import { uniqueEmail } from "./helpers";
import { fillField } from "@/helpers/form-inputs";

test.describe("/forgot-password", () => {
  test("shows the reset-link request form", async ({ page }) => {
    await page.goto("/forgot-password");

    await expect(page).toHaveTitle("Forgot password | LiveTickets");
    await expect(page.getByRole("heading", { name: "Forgot password", level: 1 })).toBeVisible();
    await expect(page.getByLabel("Email", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Send reset link" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to sign in" })).toHaveAttribute(
      "href",
      "/sign-in",
    );
  });

  test("reports a missing email before calling the server", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByRole("button", { name: "Send reset link" }).click();

    await expect(page.locator("main").getByRole("alert")).toContainText(
      "Enter your email address.",
    );
    await expect(page).toHaveURL(/\/forgot-password$/);
  });

  test("confirms the reset link and returns to an empty form", async ({ page }) => {
    const email = uniqueEmail("reset");

    await page.goto("/forgot-password");
    await fillField(page, "Email", email);
    await page.getByRole("button", { name: "Send reset link" }).click();

    await expect(page.getByText("Check your email. The link expires in 30 minutes.")).toBeVisible();
    await expect(page.getByText(`We sent a reset link to ${email}.`)).toBeVisible();
    await expect(page.getByRole("button", { name: "Use a different email" })).toBeVisible();

    await page.getByRole("button", { name: "Use a different email" }).click();

    const emailInput = page.getByLabel("Email", { exact: true });

    await expect(emailInput).toBeVisible();
    await expect(emailInput).toBeFocused();
    await expect(emailInput).toHaveValue("");
    await expect(page.getByRole("button", { name: "Send reset link" })).toBeVisible();
  });
});
