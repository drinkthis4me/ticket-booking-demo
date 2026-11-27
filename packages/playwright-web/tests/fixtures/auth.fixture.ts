import { test as base, Page } from "@playwright/test";
import { getAdminCredentials, AdminCredentials } from "@/helpers/admin-credentials";
import { signInViaApi } from "@/auth/helpers";

type AuthFixtures = {
  adminCredentials: AdminCredentials;
  signInAsSeededUser: (page?: Page) => Promise<{ email: string }>;
};

export const test = base.extend<AuthFixtures>({
  adminCredentials: async ({ page: _page }, use) => {
    await use(getAdminCredentials());
  },

  signInAsSeededUser: async ({ page, playwright }, use) => {
    const login = async (targetPage: Page = page) => {
      const { email } = await signInViaApi(
        playwright.request,
        targetPage.context(),
        test.info().workerIndex,
      );
      await targetPage.goto("/");
      return { email };
    };

    await use(login);
  },
});

export { expect } from "@playwright/test";
