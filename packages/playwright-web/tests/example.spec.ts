import { test, expect } from "@playwright/test";

test("has title", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/LiveTickets/);

  await expect(page.getByRole("heading", { name: /The seat is yours/ })).toBeVisible();
});
