# Proposal

## Why

The design system is in place, but the consumer entry point is still a one-line placeholder. The home page is the first real proof that the LiveTickets language works end to end, and every later surface reuses its header, footer, event row, and date stamp.

## What Changes

- Replace the `apps/web` home stub with the §11.1 blueprint: hero (5/7 split), category tabs, "On sale now" event rows, trust strip, "Just announced" editorial cards.
- Add the shared site header (wordmark, inline navigation, 320px search field, sign-in link, compact menu/search treatment) and the ink footer (four link groups, newsletter field, legal line).
- Add the reusable consumer components the home page needs: wordmark, date stamp, price, availability label, event row, event card, category tab row, trust item, and image fallback.
- Add a typed static catalog fixture using the §13.5 sample events, categories, and announcement data. No server endpoint is added in this change; the fixture module is the seam for a later events API.
- Use `next/image` with `images.unsplash.com` URLs (already whitelisted) for the hero and editorial cards, with the Concrete + date-stamp fallback when a source is missing.
- Add component tests for the home page structure, row links, formatting, and page-level accessibility landmarks.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-application`: adds requirements for the rendered home page composition, shared site chrome, typed catalog content sourcing, and listing-component behavior.

## Impact

- `apps/web/src/app/page.tsx`, new `apps/web/src/components/**` and `apps/web/src/lib/**` modules.
- `apps/web/src/app/layout.tsx` if chrome becomes part of the root layout.
- Existing `@ticket-booking/ui` primitives are consumed; no shared-package API changes expected.
- `apps/web` tests (Vitest + Testing Library) and image host configuration (already present).
- No database, API, or dependency changes; catalog data is local fixture data until the events API lands.
