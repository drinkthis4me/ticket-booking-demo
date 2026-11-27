import { type Page } from "@playwright/test";

export const MD_BREAKPOINT = 768;

export function isUnderMediumViewport(page: Page): boolean {
  return (page.viewportSize()?.width ?? MD_BREAKPOINT) < MD_BREAKPOINT;
}
