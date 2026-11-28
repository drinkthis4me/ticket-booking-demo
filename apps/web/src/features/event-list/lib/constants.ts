import { DEFAULT_PAGE_SIZE } from "@ticket-booking/types";
import type { CategorySlug } from "@ticket-booking/types";

/** The browse page never changes its page size from the URL. */
export const BROWSE_PAGE_SIZE = DEFAULT_PAGE_SIZE;

/** Static until the `/cities` endpoint is available. */
export const BROWSE_CITIES = ["Taipei", "Kaohsiung"] as const;

/** Static until the `/categories` endpoint is available. */
export const BROWSE_CATEGORIES: ReadonlyArray<{ slug: CategorySlug; name: string }> = [
  { slug: "concerts", name: "Concerts" },
  { slug: "comedy", name: "Comedy" },
  { slug: "theater", name: "Theater" },
  { slug: "sports", name: "Sports" },
  { slug: "festivals", name: "Festivals" },
] as const;

export function categoryName(slug: CategorySlug): string {
  return BROWSE_CATEGORIES.find((category) => category.slug === slug)?.name ?? slug;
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
