import { expect, test, type Locator, type Page } from "@playwright/test";

const VERIFY_URL = /\/api\/v1\/auth\/email-verification\/verify$/;
const SEND_URL = /\/api\/v1\/auth\/email-verification\/send$/;
const SUCCESS_COPY = "Email verified. Sign in and start booking tickets.";
const EXPIRED_COPY = "Link expired. Enter your email and we’ll send a new verification link.";
const ERROR_COPY =
  "We couldn’t verify your email. Enter your email and we’ll send a new verification link.";

async function mockVerification(page: Page, status: number) {
  await page.route(VERIFY_URL, (route) =>
    route.fulfill(
      status === 204
        ? { status }
        : {
            status,
            contentType: "application/json",
            body: JSON.stringify({ message: "verification failed" }),
          },
    ),
  );
}

async function mockSend(page: Page, status: number) {
  const payloads: unknown[] = [];

  await page.route(SEND_URL, (route) => {
    payloads.push(route.request().postDataJSON());

    return route.fulfill(
      status === 204
        ? { status }
        : {
            status,
            contentType: "application/json",
            body: JSON.stringify({ message: "send failed" }),
          },
    );
  });

  return { count: () => payloads.length, payloads };
}

/** Re-fill until hydration stops overwriting the controlled input. */
async function fillEmail(main: Locator, value: string) {
  const field = main.getByLabel("Email", { exact: true });

  await expect
    .poll(async () => {
      await field.fill(value);

      return field.inputValue();
    })
    .toBe(value);
}

test.describe("/verify-email", () => {
  test("Pending with token", async ({ page }) => {
    let finishVerify!: () => void;

    const verification = new Promise<void>((resolve) => {
      finishVerify = resolve;
    });

    await page.route(VERIFY_URL, async (route) => {
      await verification;
      await route.fulfill({ status: 204 });
    });

    try {
      const verifyRequest = page.waitForRequest(VERIFY_URL);

      await page.goto("/verify-email?token=e2e-verification-token");

      await expect(page).toHaveTitle("Verify your email | LiveTickets");

      const main = page.locator("main");
      const button = main.getByRole("button", { name: "Verifying…" });

      await expect(button).toBeVisible();
      await expect(button).toBeDisabled();
      await expect(button).toHaveAttribute("aria-busy", "true");
      await expect(button.locator("svg")).toHaveCount(0);
      await expect(main.getByText(/Verifying your email/)).toHaveCount(0);

      expect((await verifyRequest).postDataJSON()).toEqual({ token: "e2e-verification-token" });
    } finally {
      finishVerify();
    }
  });

  test("Success", async ({ page }) => {
    await mockVerification(page, 204);

    const verifyRequest = page.waitForRequest(VERIFY_URL);

    await page.goto("/verify-email?token=e2e-verification-token");

    const main = page.locator("main");
    const successCopy = main.getByText(SUCCESS_COPY);

    await expect(successCopy).toBeVisible();
    await expect(successCopy).toHaveCount(1);
    await expect(main.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/sign-in");
    await expect(main.getByRole("link", { name: "Buy tickets" })).toHaveCount(0);
    expect((await verifyRequest).postDataJSON()).toEqual({ token: "e2e-verification-token" });
  });

  test("Expired token resends a new link", async ({ page }) => {
    await mockVerification(page, 400);
    const send = await mockSend(page, 204);

    await page.goto("/verify-email?token=e2e-expired-token");

    const main = page.locator("main");

    await expect(main.getByText(EXPIRED_COPY)).toBeVisible();

    const resend = main.getByRole("button", { name: "Send a new link" });

    await resend.click();
    await expect(main.getByText("Enter your email address.")).toBeVisible();
    expect(send.count()).toBe(0);

    await fillEmail(main, "not-an-email");
    await resend.click();
    await expect(
      main.getByText("Enter a valid email address, like name@example.com."),
    ).toBeVisible();
    expect(send.count()).toBe(0);

    await fillEmail(main, "alex@example.com");
    await resend.click();

    await expect.poll(() => send.count()).toBe(1);
    expect(send.payloads[0]).toEqual({ email: "alex@example.com" });

    const dialog = page.getByRole("dialog");

    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Sent.");
    await expect(dialog).toContainText("Check spam if you don't see it within a minute.");

    // Radix hides the page while the modal is open; close it to query the form.
    await dialog.getByRole("button", { name: "Close" }).click();

    const cooldownButton = main.locator("button", { hasText: "Send a new link in 45s" });

    await expect(cooldownButton).toBeDisabled();
    await expect(cooldownButton.locator("span.tabular")).toHaveText("45");
  });

  test("Error", async ({ page }) => {
    await mockVerification(page, 500);
    const send = await mockSend(page, 500);

    await page.goto("/verify-email?token=e2e-bad-verification-token");

    const main = page.locator("main");
    const alert = main.getByRole("alert");

    await expect(alert.getByRole("heading", { name: "Something went wrong" })).toBeVisible();
    await expect(alert).toContainText(ERROR_COPY);
    await expect(alert.getByRole("link", { name: "Contact support" })).toHaveAttribute(
      "href",
      "/support",
    );
    await expect(main.getByRole("link", { name: "Sign in" })).toHaveCount(0);

    await fillEmail(main, "alex@example.com");
    await alert.getByRole("button", { name: "Send a new link" }).click();

    await expect.poll(() => send.count()).toBe(1);
    expect(send.payloads[0]).toEqual({ email: "alex@example.com" });
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(alert.getByRole("button", { name: "Send a new link" })).toBeEnabled();
  });
});
