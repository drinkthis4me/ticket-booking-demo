import { DEFAULT_PAGE_SIZE, CATEGORY_SLUG } from "@ticket-booking/types";
import type { CategorySlug } from "@ticket-booking/types";

/** The browse page never changes its page size from the URL. */
export const BROWSE_PAGE_SIZE = DEFAULT_PAGE_SIZE;

export const BROWSE_CATEGORIES: ReadonlyArray<{ label: string; value: CategorySlug }> =
  Object.values(CATEGORY_SLUG).map((value) => ({
    value,
    label: categoryLabel(value),
  }));

export function categoryLabel(slug: CategorySlug): string {
  return `${slug.charAt(0).toUpperCase()}${slug.slice(1)}`;
}

export type DatePreset = "this-week" | "this-month";

export const DATE_PRESETS: ReadonlyArray<{ label: string; value: DatePreset | "any" }> = [
  { label: "Any", value: "any" },
  { label: "This week", value: "this-week" },
  { label: "This month", value: "this-month" },
] as const;

export const SORT_OPTIONS: ReadonlyArray<{ label: string; value: string }> = [
  { value: "upcoming", label: "Date" },
  { value: "-recently_announced", label: "Recently announced" },
  { value: "title", label: "Title" },
  { value: "price", label: "Price" },
] as const;

export const WEB_DEFAULT_SORT = "upcoming";
