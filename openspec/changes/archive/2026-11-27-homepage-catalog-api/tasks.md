# Tasks

## 1. Shared status primitive

- [x] 1.1 Add `@ticket-booking/types` as a workspace dependency of `packages/ui` and verify `pnpm --filter @ticket-booking/ui typecheck` resolves `EventLifecycleDto` and `TicketAvailabilityDto` from the package root.
- [x] 1.2 Replace the ad-hoc `StatusLabel` variants with required, DTO-typed variants for `upcoming`, `ongoing`, `ended`, `cancelled`, `not_available`, `available`, `low`, `sold_out`, and `temporarily_unavailable`, preserving `data-variant` and text-only styling; verify `pnpm --filter @ticket-booking/ui typecheck` passes and no `on-sale` or `sold-out` aliases remain.

## 2. Web event labels

- [x] 2.1 Rewrite `AvailabilityLabel` to take `TicketAvailabilityDto` plus an optional on-sale date, mapping to `On sale <date>`/`Tickets unavailable`, `Available`, `Low availability`, `Sold out`, and `Temporarily unavailable`; delegate test authoring/execution to the test-writer subagent and verify every value is covered.
- [x] 2.2 Update `EventRow` to take `EventSummaryDto` and render `AvailabilityLabel` below the venue while keeping the documented date stamp, title, venue/city, and published price treatment at existing breakpoints; delegate test authoring/execution to the test-writer subagent and verify the label and row fields come from DTO data.

## 3. Cached catalog access

- [x] 3.1 Add a server-only `ofetch` instance with base URL `${API_URL}/api/v1`, JSON `Accept` header, no credentials, and no request API reads; verify `pnpm --filter web typecheck` passes and the new file contains no `cookies()` or `headers()` calls.
- [x] 3.2 Add a cached catalog loader that uses `'use cache'`, `cacheLife('days')`, and `eventCatalogSchema.parse`, returning the parsed `EventCatalogDto`; verify `pnpm --filter web typecheck` passes, the cached function contains no request-time reads, and no `try`/`catch` inside it can cache a fallback.

## 4. Homepage rendering

- [x] 4.1 Update `CategoryTabs` to consume `CategoryDto.eventCount` and derive the homepage total from `categories[].eventCount`; delegate test authoring/execution to the test-writer subagent and verify displayed counts come from DTO data.
- [x] 4.2 Update `EventCard` and `Price` to consume `EventSummaryDto.ticketing`, omit the entire price block when `startingPriceMinor` is absent, and pass `image.src || undefined` to `MediaFrame`; delegate test authoring/execution to the test-writer subagent and verify the missing-price and missing-image cases.
- [x] 4.3 Make the home page async and render from the cached catalog with hero fallback `featuredEvent ?? events[0] ?? announcements[0]`, including the empty Concrete media slot; delegate test authoring/execution to the test-writer subagent and verify mocked-loader tests cover the fallback chain and empty catalog.
- [x] 4.4 Delete `apps/web/src/features/home/lib/catalog.ts` and verify no source or test imports the fixture.
- [x] 4.5 Apply the documented homepage visual treatment: 5/7 wide, 4/4 medium, and stacked compact hero with 16:9/4:3 media and the caption below; text-only category tabs with a 1px Ash baseline, 2px ink active underline, Slate counts in parentheses, no pill or fill, and compact horizontal scroll; borderless 3:2 cards with a 16px image gap, no radius/shadow/tint, a 1/2/3-up grid, and hover limited to the title underline; delegate test authoring/execution to the test-writer subagent.

## 5. Graceful degradation

- [x] 5.1 Add a server-rendered catalog fallback that preserves the hero media/caption, category tabs, on-sale list, and just-announced card regions with compact fallback copy and no retry action; use a 12px Signal “Something went wrong” label, plain description, flush-left layout, and no illustration, red fill, pill, or dot-only indicator; delegate test authoring/execution to the test-writer subagent and verify the copy and four region slots.
- [x] 5.2 Wrap all four catalog-driven regions in one `CatalogContent` Server Component that reads a cached `CatalogResult`; expected fetch failures return a short-lived unavailable result so they cannot fail prerendering; verify a 5XX fetch failure shows fallbacks only in those regions while hero copy, header, footer, and trust strip remain visible.
- [x] 5.3 Verify a schema-valid empty catalog renders normal empty states with a `display-3` sentence, one explanatory line of at most 52ch, one primary action, and no illustration rather than fallbacks, and that the unavailable fallback contains no retry action; delegate test authoring/execution to the test-writer subagent.
- [x] 5.4 Move `apps/web/src/app/page.tsx` and its colocated `page.test.tsx` into `apps/web/src/app/(home)/` without changing the `/` URL or the test's relative import; delegate test authoring/execution to the test-writer subagent and verify home tests pass from the new path and no root `page.tsx` remains.
- [x] 5.5 Add `apps/web/src/app/(home)/error.tsx` as a Client Component safety net receiving `error` and `retry`, with plain fallback copy and a “Try again” button wired to `retry`; delegate test authoring/execution to the test-writer subagent and verify unexpected errors show the safety net while catalog 5XX responses render the `CatalogUnavailable` fallback.
- [x] 5.6 Add one `Suspense` boundary around `CatalogContent` with a static section-shaped skeleton that mirrors the four catalog regions, reserves their space, uses a 2px ink rule under section headings where present, and contains no shimmer, animation, gradient, spinner, or retry button; await the catalog read inside that boundary, delegate test authoring/execution to the test-writer subagent, and verify the skeleton is replaced by catalog content or the unavailable fallback.

## 6. Cache Components rollout

- [x] 6.1 Set `cacheComponents: true` and `partialPrefetching: true` in `apps/web/next.config.ts` and verify the Next config type-checks with no `dynamic`, `revalidate`, `fetchCache`, or `experimental.dynamicIO` conflicts.
- [x] 6.2 Add `export const instant = false` with the standard adoption TODO comment only to the four `(auth)` pages and verify a repo grep finds exactly those four opt-outs and none in `layout.tsx` or `(home)/page.tsx`.
- [x] 6.3 Move the root layout's `resolveSession()` call into an async child behind `<Suspense fallback={null}>`; delegate test authoring/execution to the test-writer subagent and verify the layout tests pass with session resolution mocked.

## 7. Integration verification

- [x] 7.1 Run the web test suite and typecheck with the catalog API reachable and verify all tests pass.
- [x] 7.2 Run `next build` with the catalog API reachable and verify the home page prerenders at `/` from the `(home)` route group with cached catalog content while the auth routes remain opted out.
- [x] 7.3 Run a cold-cache `next build` with `GET /catalog` returning 5XX and verify the build succeeds with the skeleton in the static shell, then `next start` renders compact fallbacks in all four catalog regions with no retry action and without using `(home)/error.tsx`.
- [x] 7.4 Run `next dev` with a failing catalog API and verify the static shell and section-shaped fallbacks appear with no retry button, then restore the API and verify a fresh navigation shows the skeleton while re-fetching and replaces all fallbacks with catalog data.
- [x] 7.5 Run `openspec validate homepage-catalog-api --strict` and verify the change validates with no errors.
- [x] 7.6 Review the implemented homepage against `apps/web/DESIGN.md` using the recorded exceptions in `design.md`, and verify no new tokens, breakpoints, pills, card borders, shadows, gradients, or shimmer were introduced.
