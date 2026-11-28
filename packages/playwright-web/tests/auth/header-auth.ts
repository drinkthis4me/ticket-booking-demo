import { expect, type Locator, type Page } from "@playwright/test";
import { isUnderMediumViewport } from "@/helpers/viewport";

function headerControls(page: Page): {
  header: Locator;
  menu: Locator;
  account: Locator;
} {
  const header = page.getByRole("banner");

  return {
    header,
    menu: header.getByRole("button", { name: "Menu" }),
    account: header.getByRole("button", { name: "Account" }),
  };
}

export function headerSignOutControl(panel: Locator): Locator {
  return panel
    .getByRole("menuitem", { name: "Sign out" })
    .or(panel.getByRole("button", { name: "Sign out" }));
}

/** Clicks can land before hydration; retry until the panel actually mounts. */
export async function openUntilVisible(trigger: Locator, panel: Locator): Promise<void> {
  await expect
    .poll(async () => {
      if (!(await panel.isVisible())) {
        await trigger.click();
      }

      return panel.isVisible();
    })
    .toBe(true);
}

/**
 * Opens whichever auth control the current viewport renders:
 * - the wide Account dropdown
 * - or the compact Menu sheet
 *
 *  Reuses an already-open panel.
 */
export async function openHeaderAuth(page: Page): Promise<Locator> {
  const { menu, account } = headerControls(page);

  if (isUnderMediumViewport(page)) {
    const sheet = page.getByRole("dialog", { name: "Menu" });

    if (!(await sheet.isVisible())) {
      await openUntilVisible(menu, sheet);
    }

    return sheet;
  } else {
    const dropdown = page.getByRole("menu");

    if (!(await dropdown.isVisible())) {
      await expect(account).toBeVisible();
      await openUntilVisible(account, dropdown);
    }

    return dropdown;
  }
}

export async function expectSignedInHeader(page: Page, email: string): Promise<Locator> {
  const panel = await openHeaderAuth(page);

  await expect(panel.getByText(email, { exact: true })).toBeVisible();
  await expect(headerSignOutControl(panel)).toBeVisible();

  return panel;
}

export async function signOutFromHeader(page: Page): Promise<void> {
  const panel = await openHeaderAuth(page);

  await headerSignOutControl(panel).click();
}

export async function expectGuestHeader(page: Page): Promise<void> {
  const { header, menu, account } = headerControls(page);

  await expect(account).toHaveCount(0);

  if (!isUnderMediumViewport(page)) {
    await expect(header.getByRole("link", { name: "Sign in" })).toBeVisible();
    return;
  }

  const sheet = page.getByRole("dialog", { name: "Menu" });

  // A sheet left over from sign-out can still be in its 240ms exit animation.
  // isVisible() stays true during that window, so wait for it to unmount before
  // opening a fresh one; otherwise the locator resolves against a closing node.
  await expect(sheet).toBeHidden();
  await openUntilVisible(menu, sheet);

  await expect(sheet.getByRole("link", { name: "Sign in" })).toBeVisible();
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toBeHidden();
}
