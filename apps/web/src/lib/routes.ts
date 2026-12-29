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
  checkout: "/checkout",
  about: "/about",
  careers: "/careers",
  press: "/press",
  support: "/support",
  accessibility: "/accessibility",
  terms: "/terms",
  privacy: "/privacy",
} as const;

export type BrowseRange = "this-week";

/** Detail page for one event: `/events/{slug}-{id}`. */
export function eventHref(slug: string, id: string) {
  return `${routes.events}/${encodeURIComponent(slug)}-${id}`;
}

/** Seat selection page for one event: `/events/{slug}-{id}/seats`. */
export function eventSeatsHref(slug: string, id: string) {
  return `${eventHref(slug, id)}/seats`;
}

/** Detail page for one venue. */
export function venueHref(slug: string) {
  return `${routes.venues}/${encodeURIComponent(slug)}`;
}

/** Browse results filtered to one category. */
export function categoryHref(slug: string) {
  return `${routes.events}?category=${encodeURIComponent(slug)}`;
}

/** Browse results, optionally limited to a date range. */
export function browseHref(options?: { range?: BrowseRange }) {
  return options?.range ? `${routes.events}?range=${options.range}` : routes.events;
}

/** Search results for a query, or the browse index. */
export function searchHref(query?: string) {
  const trimmed = query?.trim();
  return trimmed ? `${routes.events}?search=${encodeURIComponent(trimmed)}` : routes.events;
}

/** Checkout page for an active hold. */
export function checkoutHoldHref(holdId: string) {
  return `${routes.checkout}/holds/${encodeURIComponent(holdId)}`;
}

/** Payment confirmation page for a recorded booking. */
export function checkoutSuccessHref(bookingId: string) {
  return `${routes.checkout}/success/${encodeURIComponent(bookingId)}`;
}

/** Detail page for one booking in My tickets. */
export function bookingHref(bookingId: string) {
  return `${routes.tickets}/${encodeURIComponent(bookingId)}`;
}

/** Allow only same-origin relative paths for auth redirects. */
export function safeCallbackPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

/** Sign-in page, optionally returning to a safe internal path. */
export function signInHref(callbackUrl?: string) {
  const safe = safeCallbackPath(callbackUrl);
  return safe ? `${routes.signIn}?callbackUrl=${encodeURIComponent(safe)}` : routes.signIn;
}

/** Sign-up page, optionally returning to a safe internal path. */
export function signUpHref(callbackUrl?: string) {
  const safe = safeCallbackPath(callbackUrl);
  return safe ? `${routes.signUp}?callbackUrl=${encodeURIComponent(safe)}` : routes.signUp;
}
