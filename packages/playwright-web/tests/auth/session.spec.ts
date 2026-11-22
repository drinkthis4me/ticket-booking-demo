import { expect, test } from "@/fixtures/auth.fixture";
import { revokeSession, SESSION_COOKIE_NAME } from "./helpers";

test.describe("session state", () => {
  test("header shows a sign-in link for guests", async ({ page }) => {
    await page.goto("/");

    const header = page.getByRole("banner");

    await expect(header.getByRole("link", { name: "Sign in" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Account" })).toHaveCount(0);
  });

  test("header shows the account menu for a signed-in user", async ({
    page,
    signInAsAdmin,
    adminCredentials,
  }) => {
    await signInAsAdmin(page);

    await page.goto("/");

    const account = page.getByRole("banner").getByRole("button", { name: "Account" });

    await expect(account).toBeVisible();

    await account.click();

    await expect(page.getByText(adminCredentials.email, { exact: true })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Sign out" })).toBeVisible();
  });

  test("redirects signed-in users away from auth pages", async ({ page, signInAsAdmin }) => {
    await signInAsAdmin(page);

    for (const path of ["/sign-in", "/sign-up", "/forgot-password"]) {
      await test.step(`guest-only ${path}`, async () => {
        await page.goto(path);

        await expect(page).toHaveURL("/");
        await expect(
          page.getByRole("banner").getByRole("button", { name: "Account" }),
        ).toBeVisible();
      });
    }
  });

  test("signs out cleanly when the session cookie is already stale", async ({
    page,
    context,
    playwright,
    signInAsAdmin,
  }) => {
    await signInAsAdmin(page);

    await page.goto("/");

    const account = page.getByRole("banner").getByRole("button", { name: "Account" });
    await expect(account).toBeVisible();

    const session = (await context.cookies()).find((cookie) => cookie.name === SESSION_COOKIE_NAME);
    expect(session, "session cookie should be present before revocation").toBeDefined();

    await revokeSession(playwright.request, session!.value);

    await account.click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeVisible();
    await expect
      .poll(async () => {
        const remaining = await context.cookies();
        return remaining.some((cookie) => cookie.name === SESSION_COOKIE_NAME);
      })
      .toBe(false);
  });
});
