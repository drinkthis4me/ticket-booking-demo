import { expect, test } from "@playwright/test";
import { TEST_PASSWORD, uniqueEmail } from "./helpers";
import { fillField } from "@/helpers/form-inputs";

test.describe("/sign-up", () => {
  test("shows the sign-up form and sign-in link", async ({ page }) => {
    await page.goto("/sign-up");

    await expect(page).toHaveTitle("Create an account | LiveTickets");
    await expect(page.getByRole("heading", { name: "Create an account", level: 1 })).toBeVisible();
    await expect(page.getByLabel("Email", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Confirm password", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
    await expect(page.locator("main").getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/sign-in",
    );
  });

  test("reports missing fields before calling the server", async ({ page }) => {
    await page.goto("/sign-up");
    await page.getByRole("button", { name: "Create account" }).click();

    const summary = page.locator("main").getByRole("alert");

    await expect(summary).toContainText("Enter your email address.");
    await expect(summary).toContainText("Enter a password.");
    await expect(summary).toContainText("Confirm your password.");
    await expect(page).toHaveURL(/\/sign-up$/);
  });

  test("rejects mismatched passwords", async ({ page }) => {
    await page.goto("/sign-up");
    await fillField(page, "Email", uniqueEmail("sign-up"));
    await fillField(page, "Password", TEST_PASSWORD);
    await fillField(page, "Confirm password", "different-password");
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page.locator("main").getByRole("alert")).toContainText("Passwords do not match.");
    await expect(page).toHaveURL(/\/sign-up$/);
  });

  test("shows verification messages", async ({ page }) => {
    const testEmail = uniqueEmail("sign-up");
    await page.goto("/sign-up");
    await fillField(page, "Email", testEmail);
    await fillField(page, "Password", TEST_PASSWORD);
    await fillField(page, "Confirm password", TEST_PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(
      page.getByText(
        `We sent a verification link to ${testEmail}. Verify your email to buy tickets.`,
      ),
    ).toBeVisible();
    await expect(page.locator("main").getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/sign-in",
    );
    await expect(page.getByRole("button", { name: "Resend" })).toBeVisible();
  });
});
