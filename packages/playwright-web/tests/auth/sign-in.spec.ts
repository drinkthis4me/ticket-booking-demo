import { expect, test } from "@playwright/test";

import { createAccount, fillField, TEST_PASSWORD, uniqueEmail } from "./helpers.js";

test.describe("/sign-in", () => {
  test("shows the sign-in form and account links", async ({ page }) => {
    await page.goto("/sign-in");

    await expect(page).toHaveTitle("Sign in | LiveTickets");
    await expect(page.getByRole("heading", { name: "Sign in", level: 1 })).toBeVisible();
    await expect(page.getByLabel("Email", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Forgot password?" })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
    await expect(page.getByRole("link", { name: "Create an account" })).toHaveAttribute(
      "href",
      "/sign-up",
    );
  });

  test("reports missing credentials before calling the server", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByRole("button", { name: "Sign in" }).click();

    const summary = page.locator("main").getByRole("alert");

    await expect(summary).toContainText("Enter your email address.");
    await expect(summary).toContainText("Enter your password.");
    await expect(page).toHaveURL(/\/sign-in$/);
  });

  test("shows a server error for invalid credentials", async ({ page }) => {
    await page.goto("/sign-in");
    await fillField(page, "Email", uniqueEmail("missing"));
    await fillField(page, "Password", "wrong-password");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page.locator("main").getByRole("alert")).toContainText(
      "Invalid email or password",
    );
    await expect(page).toHaveURL(/\/sign-in$/);
  });

  test("signs in, shows the account, and signs out", async ({ page, request }) => {
    const email = uniqueEmail("sign-in");

    await createAccount(request, email);

    await page.goto("/sign-in");
    await fillField(page, "Email", email);
    await fillField(page, "Password", TEST_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("button", { name: "Account" })).toBeVisible();

    await page.getByRole("button", { name: "Account" }).click();

    await expect(page.getByText(email)).toBeVisible();

    await page.getByRole("menuitem", { name: "Sign out" }).click();

    await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeVisible();
  });
});
