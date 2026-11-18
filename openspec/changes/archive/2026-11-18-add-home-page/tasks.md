# Tasks

## 1. Foundations

- [x] 1.1 Read the version-accurate Next.js 16 guides under `apps/web/node_modules/next/dist/docs/` for `next/image`, `metadata`, `viewport`, and `next/font`; record any API differences from the design's assumptions before writing code, and verify the notes name the files consulted.
- [x] 1.2 Add `apps/web/src/lib/routes.ts` with the route constants for events, venues, tickets, sign in, browse, and search; verify a unit test asserts every header, hero, row, and footer href uses a constant.
- [x] 1.3 Add `apps/web/src/lib/catalog.ts` with `Category`, `EventSummary`, `Announcement`, and `HomeCatalog` types plus the single `homeCatalog` fixture built from DESIGN.md §13.5 (seven events, five category counts, three announcements, `275` total, Unsplash hero/card URLs and alt text); verify `pnpm --filter @ticket-booking/web typecheck` passes and a unit test asserts counts, unique slugs, parseable ISO dates, US venue time zones, and every required field.
- [x] 1.4 Add `apps/web/src/lib/format.ts` with `formatDateStamp`, `formatRowDate`, `formatAnnouncementDate`, and `formatPrice`; verify unit tests with a fixed `now` assert the stacked stamp, the 12-month year rule, venue-time-zone output, `$64` for whole dollars, cents for totals, and tabular-ready strings.
- [x] 1.5 Add `apps/web/src/lib/catalog.test.ts` and `apps/web/src/lib/format.test.ts`; verify `pnpm --filter @ticket-booking/web test` runs both files green.

## 2. Listing components

- [x] 2.1 Add `apps/web/src/components/date-stamp.tsx` rendering the 64px (48px compact) two-line stamp with weekday 12/600 ink and month/day 12/500 slate, tabular; verify a component test asserts both lines and the accessible text.
- [x] 2.2 Add `apps/web/src/components/price.tsx` and `apps/web/src/components/availability-label.tsx`; price renders 16/600 tabular right-aligned with an optional 12px “incl. fees” note, availability renders text-only `Low availability` in Signal or `Sold out` in Slate; verify component tests cover both availability variants and the no-label case.
- [x] 2.3 Add `apps/web/src/components/media-frame.tsx` with the hero 16:9/4:3 and card 3:2 aspect ratios, `next/image` `fill`/`sizes`, priority only for the hero, and the Concrete + date-stamp fallback when `src` is absent; verify component tests assert alt text, priority placement, reserved ratio classes, and the fallback without an icon.
- [x] 2.4 Add `apps/web/src/components/event-row.tsx` as one link per row with the date stamp, 56px thumbnail (48px compact), two-line title, venue/city, availability below the venue, 120px right-aligned price, Concrete hover, title underline, and inset ink focus ring; verify tests assert one link per row, the visible fields, and that no link or button is nested inside.
- [x] 2.5 Add `apps/web/src/components/event-card.tsx` with borderless 3:2 media, date, two-line title, venue, and either the price or the on-sale date; verify tests cover the published-price and on-sale-date variants and that hover styling does not include transform or image zoom.
- [x] 2.6 Add `apps/web/src/components/category-tabs.tsx` as a `<nav aria-label="Categories">` of links with counts in Slate, `aria-current="page"` on the active tab, a 1px Ash baseline, a 2px ink active underline, and horizontal overflow without a scrollbar below `md`; verify tests assert the link semantics, counts, active marker, and labels.
- [x] 2.7 Add `apps/web/src/components/trust-strip.tsx` with the three exact §11.1 trust statements and 1px Ash top rules that stack on compact; verify a component test asserts the exact copy and the three-item structure.
- [x] 2.8 Verify every component in this group has no arbitrary spacing values, radius, shadow, gradient, or dark variant by running `rg "rounded|shadow|drop-shadow|backdrop-blur|gradient|dark:" apps/web/src/components` and confirming only intentional documentation references remain.

## 3. Site chrome

- [x] 3.1 Add `apps/web/src/components/wordmark.tsx` with “Live” in Brand Ink and “Tickets” in Brand Red, Archivo 700, `-0.035em` tracking, 20px compact / 24px wide sizes, and a home link that is not underlined on hover; verify a test asserts the two-tone markup, the link destination, and the absence of a tagline or glyph.
- [x] 3.2 Add `apps/web/src/components/site-header.tsx` with the sticky 56px/64px header, opaque paper background, 1px Ash bottom rule, wide inline navigation, 320px search field with the visible label “Search events, artists, venues” and a Search action, and sign in; verify header tests cover the wide layout, landmark roles, and the search form target.
- [x] 3.3 Add `apps/web/src/components/compact-header.tsx` as the only header client island: two 44px icon buttons (`aria-label` “Menu” and “Search events”) open one `Sheet` with the navigation list or the focused search form, and Escape closes it; verify tests open each mode, assert the sheet content, and confirm the trigger labels.
- [x] 3.4 Add `apps/web/src/components/newsletter-form.tsx` with a visible 12px label “Presale codes and on-sale dates”, an inverse 48px email field, a “Sign up” action, inline validation, and a local confirmation state; verify tests cover the label association, invalid email message, and the success copy without a network request.
- [x] 3.5 Add `apps/web/src/components/site-footer.tsx` on the ink surface with the four groups (Events, Venues, Support, LiveTickets), the newsletter form, and the 12px Mist legal line; verify tests assert all four group headings, every group link, the ink surface class, and the legal copy.
- [x] 3.6 Run the chrome test files with `pnpm --filter @ticket-booking/web test`; verify they pass and that no chrome component adds a second H1 or a nested landmark.

## 4. Home page composition

- [x] 4.1 Replace the `apps/web/src/app/page.tsx` stub with the §11.1 hero: the H1 “The seat is yours.”, the supporting line, primary “Browse events”, secondary “See what’s on this week”, the 5/7 → 4/4 → stacked split, and the featured event caption below the image (date, title, venue, never overlaid); verify page tests assert the copy, single H1, split classes, and caption position.
- [x] 4.2 Add the category tab row and the “On sale now” section with the total event count, seven event rows, and an “All 275 events” link; verify page tests assert the heading, the total from `homeCatalog`, the row count, each row href, and the availability text only on data-backed rows.
- [x] 4.3 Add the “Just announced” section with the three editorial cards in a 3-up / 2-up / 1-up grid; verify page tests assert the section heading, card count, and grid classes.
- [x] 4.4 Add the trust strip above the footer and compose the footer at the end of the page; verify tests assert the three trust statements render after the cards and before the footer content.
- [x] 4.5 Move `SiteHeader` and `SiteFooter` into `apps/web/src/app/layout.tsx`, make the body a `min-h-screen` flex column with `<main id="main">`, and wire the page metadata plus `themeColor: "#FAFBFC"` using the API confirmed in task 1.1; verify `pnpm --filter @ticket-booking/web typecheck` passes and a layout test renders one banner, one main, one contentinfo, and the expected title.
- [x] 4.6 Add `apps/web/src/app/page.test.tsx` covering the whole composed page: heading order, landmark counts, tab counts, row and card counts, exact hero/trust copy, the fallback image slot, and the footer groups; verify `pnpm --filter @ticket-booking/web test` passes without network access.
- [x] 4.7 Audit the page against §16's home-relevant checklist (no radius/shadow/gradient, red ≤5% and only permitted roles, 1px hairlines, ink primary button, no middot metadata, no all-caps labels, no arrow glyphs, no invented urgency) and record the result in the change notes; verify `rg "rounded|shadow|drop-shadow|backdrop-blur|gradient|dark:" apps/web/src/app apps/web/src/components` returns no rendered styling matches.

## 5. Integration verification

- [x] 5.1 Run `pnpm typecheck` from the repository root; verify it completes without errors and covers `apps/web` and `packages/ui`.
- [x] 5.2 Run `pnpm --filter @ticket-booking/web build`; verify the production build succeeds, the home route is prerendered or server-rendered as expected, and the emitted CSS contains the page's type, palette, and grid utilities.
- [x] 5.3 Run `pnpm lint` and `pnpm format`; fix reported issues with `pnpm lint:fix` / `pnpm format:fix` and verify both checks pass.
- [x] 5.4 Start `pnpm --filter @ticket-booking/web dev` and verify the home page returns 200 with the paper background, Archivo, hero image loading through the Next image optimizer, and both the wide and compact headers behaving as designed.
- [x] 5.5 Verify layout at 320, 360, 768, 1024, 1440, and 1920px: no horizontal page scroll, hero split changes at `md`/`lg`, cards go 1/2/3-up, rows stay 80/88px, tabs scroll below `md`, and the footer groups collapse.
- [x] 5.6 Verify keyboard behavior on the home page: tab order follows the visual order, category links and rows show the inset ink ring, the compact menu/search sheet traps focus and returns it to the trigger, and the newsletter form validates and confirms by keyboard alone.

## Workflow follow-up

- Archive the change after review and verification are complete.
