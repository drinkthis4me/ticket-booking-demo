/**
 * Route constants for the consumer app.
 *
 * Header, hero, row, card, tab, and footer links must build from these values so
 * destinations stay in one place while the remaining surfaces are built.
 */
export const routes = {
  home: "/",
  events: "/events",
  venues: "/venues",
  tickets: "/tickets",
  signIn: "/sign-in",
  signUp: "/sign-up",
  verifyEmail: "/verify-email",
  forgotPassword: "/forgot-password",
  clearSession: "/api/auth/session/clear",
  account: "/account",
  browse: "/events",
  search: "/search",
  about: "/about",
  careers: "/careers",
  press: "/press",
  support: "/support",
  accessibility: "/accessibility",
  terms: "/terms",
  privacy: "/privacy",
} as const;

export type BrowseRange = "this-week";

/** Detail page for one event. */
export function eventHref(slug: string) {
  return `${routes.events}/${encodeURIComponent(slug)}`;
}

/** Detail page for one venue. */
export function venueHref(slug: string) {
  return `${routes.venues}/${encodeURIComponent(slug)}`;
}

/** Browse results filtered to one category. */
export function categoryHref(slug: string) {
  return `${routes.browse}?category=${encodeURIComponent(slug)}`;
}

/** Browse results, optionally limited to a date range. */
export function browseHref(options?: { range?: BrowseRange }) {
  return options?.range ? `${routes.browse}?range=${options.range}` : routes.browse;
}

/** Search results for a query, or the empty search index. */
export function searchHref(query?: string) {
  const trimmed = query?.trim();
  return trimmed ? `${routes.search}?q=${encodeURIComponent(trimmed)}` : routes.search;
}
