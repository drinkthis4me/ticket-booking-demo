import { expect, test } from "@/fixtures/auth.fixture";
import { expectGuestHeader, expectSignedInHeader, signOutFromHeader } from "@/auth/header-auth";
import { revokeSession, SESSION_COOKIE_NAME } from "./helpers";

test.describe("session state", () => {
  test("header shows a sign-in link for guests", async ({ page }) => {
    await page.goto("/");

    await expectGuestHeader(page);
  });

  test("redirects signed-in users away from auth pages", async ({ page, signInAsSeededUser }) => {
    await signInAsSeededUser(page);

    for (const path of ["/sign-in", "/sign-up", "/forgot-password"]) {
      await test.step(`guest-only ${path}`, async () => {
        await page.goto(path);

        await expect(page).toHaveURL("/");
      });
    }
  });

  test("header shows the account menu for a signed-in user", async ({
    page,
    signInAsSeededUser,
  }) => {
    await page.goto("/");

    const { email } = await signInAsSeededUser(page);

    await expectSignedInHeader(page, email);
  });

  test("signs out cleanly when the session cookie is already stale", async ({
    page,
    context,
    playwright,
    signInAsSeededUser,
  }) => {
    await page.goto("/");
    const { email } = await signInAsSeededUser(page);

    await expectSignedInHeader(page, email);

    const session = (await context.cookies()).find((cookie) => cookie.name === SESSION_COOKIE_NAME);
    expect(session, "session cookie should be present before revocation").toBeDefined();

    await revokeSession(playwright.request, session!.value);

    await signOutFromHeader(page);

    await expect(page).toHaveURL("/");
    await expectGuestHeader(page);
    await expect
      .poll(async () => {
        const remaining = await context.cookies();
        return remaining.some((cookie) => cookie.name === SESSION_COOKIE_NAME);
      })
      .toBe(false);
  });
});
