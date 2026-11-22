import { test as base, Page } from "@playwright/test";
import { getAdminCredentials, AdminCredentials } from "@/helpers/admin-credentials";

type AuthFixtures = {
  adminCredentials: AdminCredentials;
  signInAsAdmin: (page?: Page) => Promise<void>;
};

export const test = base.extend<AuthFixtures>({
  adminCredentials: async ({ page: _page }, use) => {
    await use(getAdminCredentials());
  },

  signInAsAdmin: async ({ page, adminCredentials }, use) => {
    const login = async (targetPage: Page = page) => {
      await targetPage.goto("/sign-in");
      await targetPage.getByLabel(/email/i).fill(adminCredentials.email);
      await targetPage.getByLabel(/password/i).fill(adminCredentials.password);
      await targetPage.getByRole("button", { name: /sign in/i }).click();
      await targetPage.waitForURL((url) => url.pathname === "/");
    };

    await use(login);
  },
});

export { expect } from "@playwright/test";
