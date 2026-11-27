import { type Page, expect } from "@playwright/test";

/**
 * Next hydrates after `load`, and React can overwrite a value typed before
 * hydration. Re-fill until the controlled input keeps it.
 */
export async function fillField(page: Page, label: string, value: string): Promise<void> {
  const field = page.getByLabel(label, { exact: true });

  await expect
    .poll(async () => {
      await field.fill(value);

      return field.inputValue();
    })
    .toBe(value);
}
