# Design

## Context

See `proposal.md` for motivation. The current homepage in `apps/web` reads a synchronous fixture from `apps/web/src/features/home/lib/catalog.ts`, while the server already exposes a curated catalog endpoint. The shared `EventSummaryDto` now carries `eventLifecycle` and nested `ticketing` data; `packages/types` and `apps/server` changes for that contract are prerequisites and are out of scope here.

`apps/web` is on Next.js 16.4.6 with no Cache Components flag, no existing `dynamic`/`revalidate`/`fetchCache` exports, and no `experimental.dynamicIO` or `useCache` config. The root layout currently awaits `resolveSession()`, which reads cookies. `src/lib/api/http.ts` is a client-only instance with a relative base URL, and `serverApiRequest` reads cookies and headers per request, so neither is suitable for a cached public catalog read. `packages/ui` currently exposes `StatusLabel` with ad-hoc variants such as `on-sale` and `sold-out`, and has no dependency on `@ticket-booking/types`.

## Design-system alignment

`apps/web/DESIGN.md` is the visual source of truth. Keep its paper/ink palette, Archivo type tokens, 4px spacing scale, 4/8/12-column grid, square surfaces, 1px hairlines, zero shadows, and no new breakpoints. The homepage keeps the 5/7 hero split, text-only category tabs with Slate counts in parentheses, ruled event rows, and borderless editorial cards. Do not introduce pills, filled status tags, card wrappers, gradients, shimmer, or custom breakpoints.

The following approved choices are deliberate exceptions to `DESIGN.md` and stay in force:

- `EventCard` omits the whole price/on-sale block when `ticketing.startingPriceMinor` is absent, rather than showing the on-sale-date fallback from `DESIGN.md` §10.8.
- The catalog Suspense fallback is one static section-shaped skeleton. It reserves the four region spaces and uses a 2px ink rule under section headings where present, but has no shimmer, animation, gradient, spinner, or retry control.
- The catalog error fallback keeps four compact region slots and no retry action. It uses the documented 12px Signal “Something went wrong” label and plain description, but does not render a primary action.
- `cancelled` remains Slate in `StatusLabel`; `DESIGN.md` §10.13 uses Signal text for booking cancellations.
- “Just announced” remains before the trust strip, preserving the current homepage sequence instead of the trust-strip-first order in `DESIGN.md` §11.1.

`EventSummaryDto` exposes `ticketing.startingPriceMinor` but no price count, so the homepage cannot tell whether multiple prices exist. Keep the current “From” treatment when a starting price is published rather than changing `packages/types` in this change.

## Goals / Non-Goals

**Goals:**

- Make `GET /catalog` the only production source for homepage data, validated with the shared catalog schema and passed to components as DTOs.
- Cache the curated catalog long enough for its content to participate in prerendering and instant navigation.
- Keep Cache Components validation active for the root layout and homepage while deferring all other routes to a later change.
- Make the shared status primitive express the lifecycle/availability contract with exact DTO values.
- Render availability from the ticket availability DTO in the event row.
- Keep the homepage available and recoverable when the curated catalog fails.

**Non-Goals:**

- No changes to `packages/types` or `apps/server`.
- No migration of the auth pages, route handler, or any other route beyond an explicit opt-out.
- No mutation-driven cache invalidation or cache tagging; recovery is user-initiated section retry.
- No new design tokens; label colors reuse existing LiveTickets roles.
- No adapter/view-model layer between DTOs and homepage components.

## Decisions

### 1. Cache at the data-function boundary with `cacheLife('days')`

A server-only loader wraps the catalog request in `'use cache'` and calls `cacheLife('days')`. The built-in `days` profile (`stale: 5m`, `revalidate: 1d`, `expire: 1w`) clears Next's prerender thresholds, so catalog content can be delivered from the static shell/App Shell rather than becoming a dynamic hole. Curated events rarely change, which matches this lifetime.

Alternatives considered:

- **Request-time streaming with `no-store`**: always fresh and avoids build-time API access, but pushes all catalog content out of the instant shell. Rejected.
- **Short cache lifetime**: avoids prerender dependency, but becomes a dynamic hole and undermines instant navigation. Rejected.
- **Full-route cache**: too broad; only the catalog data is curated and reusable.

### 2. Use a new server-only `ofetch` instance

Add a small server-only client whose base URL is `${API_URL}/api/v1`, with no credentials and no `cookies()`/`headers()` reads. The cached loader parses the response with `eventCatalogSchema` before returning it. Next caches the function's serializable return value; no `fetch` cache options are needed.

Alternatives considered:

- `src/lib/api/http.ts`: client-only, relative base URL, browser cookie jar; unusable in a cached server function.
- `serverApiRequest`: reads request cookies and headers, making it a blocking request-time read and semantically wrong for a public endpoint.
- Raw `fetch`: viable, but a dedicated `ofetch` instance keeps configuration localized and consistent with the existing API client style.

### 3. Consume DTOs directly

Components receive `EventSummaryDto`, `CategoryDto`, `EventLifecycleDto`, and `TicketAvailabilityDto` directly from `@ticket-booking/types`. The page derives the total from `categories[].eventCount`. `MediaFrame` receives `image.src || undefined`. The price block is omitted entirely when `ticketing.startingPriceMinor` is absent, including the card's on-sale fallback; this and the “From” treatment are recorded in Design-system alignment. The hero uses `featuredEvent ?? events[0] ?? announcements[0]`, and an empty catalog renders static hero copy with an empty Concrete media slot and no caption.

Alternatives considered:

- A custom `HomeCatalog` view model: adds translation code that can drift from the DTO contract. Rejected.
- Keeping the fixture as a fallback: would hide API failures and violate source-of-truth requirements. Rejected.

### 4. Enable Cache Components with a narrow rollout

Set `cacheComponents: true` and `partialPrefetching: true` in `apps/web/next.config.ts`. Add `instant = false` by hand only to the four `(auth)` pages, with the standard adoption TODO comment. Do not add it to the root layout or homepage: the highest opt-out wins, so a root-layout opt-out would silently disable homepage validation.

The root layout's `resolveSession()` call moves into an async child behind `<Suspense fallback={null}>`. `AuthHydrator` renders `null`, and `AccountMenu` already begins signed out, so the static shell stays correct without waiting on cookies.

Alternatives considered:

- Running `cache-components-instant-false` and leaving its root-layout insertion: would mask the homepage. Rejected.
- Running the codemod then manually removing the root opt-out: acceptable but more churn than hand-adding four exports.

### 5. DTO-shaped shared status primitive with a web availability wrapper

Add `@ticket-booking/types` as a workspace dependency of `packages/ui`. Replace `StatusLabel`'s ad-hoc variants with exact lifecycle and ticket-availability DTO values, keep `variant` required, and preserve `data-variant` for assertions. Use 12/500 caption text with no border, fill, radius, shadow, dot, or icon. Style roles remain text-only: `low` uses Signal; `upcoming`, `ongoing`, and `not_available` use Brand Ink; the remaining states use Slate, including the approved `cancelled` exception from Design-system alignment.

In `apps/web`, rewrite the fixture-backed `AvailabilityLabel` to take `TicketAvailabilityDto` plus an optional on-sale date and render it below the venue. `EventRow` keeps its documented date stamp, title, venue/city, availability, and right-aligned published price treatment across the existing breakpoints.

Alternatives considered:

- A separate `LifecycleLabel` on each row: removed with the EventRow changes; the row keeps its documented availability-only label.
- Keeping DTO variants duplicated in web-only types: would let the shared primitive drift from the contract. Rejected.

### 6. Test at the wrapper boundary

Page tests mock the cached catalog loader rather than invoking a function containing `cacheLife`, which expects a Next cache scope. Label tests assert copy, `data-variant`, and styling class. Because `packages/ui` has no test runner, shared primitive behavior is covered by typecheck plus the web wrapper tests. Test authoring and execution are delegated to the test-writer subagent during implementation.

### 7. Degrade gracefully outside the cache

All four catalog-driven regions — hero media/caption, category tabs, on-sale list, and just-announced cards — live in one `CatalogContent` Server Component that reads the catalog once. The cached `loadHomeCatalog()` returns a `CatalogResult` union. On success it caches a schema-valid `EventCatalogDto` with a long lifetime and the `home-catalog` tag. On an expected catalog fetch failure (`FetchError` with no response or a 5XX response) it switches to `cacheLife('seconds')` and returns a short-lived unavailable result. Unexpected errors — schema drift, framework/cache errors, and other non-catalog failures — still rethrow.

`CatalogContent` renders `CatalogUnavailable` when the result is unavailable. This server-rendered fallback preserves the four region slots with compact copy such as “Featured event unavailable”, “Categories unavailable”, “Events unavailable”, and “Announcements unavailable”, and renders no retry action. Use the documented error treatment: a 12px Signal “Something went wrong” label, plain description, flush-left layout, and no illustration, red fill, pill, or dot-only indicator. Static hero copy, header, footer, and trust strip stay outside the catalog subtree and remain visible.

Because no error escapes the cached function, a cold prerender with a failing API no longer fails `next build`. The `seconds` profile is short-lived, so the unavailable result is excluded from the static shell; the skeleton is prerendered and `CatalogUnavailable` streams in at request time. A successful entry remains long-lived and tagged. When a warm cache refresh fails, Next keeps serving the last successful catalog and retries later, so no fallback appears. A schema-valid empty catalog is a normal empty state, not an error. Recovery after a cold failure happens when the short-lived entry expires rather than through an in-page retry.

One `<Suspense>` boundary still wraps the catalog subtree with a static section-shaped skeleton that mirrors the four regions, reserves their space, and contains no retry control. Use a 2px ink rule under section headings where present and no shimmer, animation, gradient, spinner, or retry control. The catalog read is awaited inside that Suspense boundary so loading state is independent of error state. With a long-lived catalog cache, the resolved catalog normally joins the static shell and the skeleton is not visible.

Alternatives considered:

- Four separate fallbacks with a retry button each: rejected because all regions share one catalog source and failure, so four identical recovery actions are redundant and visually noisy.
- Per-section `Suspense` skeletons: rejected because one catalog read makes all four regions suspend and resolve together; one section-shaped skeleton avoids duplicated loading layout while independent section loaders are out of scope.
- A `catchError` boundary with one shared retry: rejected because the cold-build failure happens in the cached data path before recovery UI can help, and a retry control adds recovery affordance the design no longer promises.
- A route-level `error.tsx` as the catalog fallback: rejected because a 5XX would replace the whole homepage, which is worse than a degraded section. A separate route-level safety net is still added for unexpected errors in decision 8.
- Catching inside the cached loader with the success lifetime: rejected because it would cache the error state for hours. The accepted variant switches the error branch to `seconds`, so the failure is only a transient dynamic result.
- Client-only polling or manual `router.refresh()`: rejected because recovery is tied to cache revalidation, not a single client subtree.

### 8. Home route group with a safety-net error boundary

Move `app/page.tsx` and its colocated `page.test.tsx` into `app/(home)/`. Route groups are omitted from URLs, so `/` is unchanged and the test's relative `./page` import keeps working. Add `app/(home)/error.tsx` as a Client Component that receives `error` and `retry`, renders plain fallback copy, and offers a “Try again” button wired to `retry()`. Because `error.js` wraps the segment's page but not the root layout above it, the header and footer remain visible. This is a last-resort boundary for unexpected errors only: known catalog failures render the `CatalogUnavailable` fallback from decision 7.

Alternatives considered:

- Keeping the page at the app root: rejected because there is no segment-scoped place for a home-only safety net.
- Using `(home)/error.tsx` for catalog 5XX: rejected because it would replace the whole homepage instead of showing the in-place catalog fallback.
- Adding a global `error.tsx`: rejected because it would catch errors for every route, not just the home segment.

## Risks / Trade-offs

- **Build-time API failure**: a cold prerender calls `GET /catalog`. → The single catalog boundary is expected to render a section-shaped degraded fallback instead of failing the homepage; verify both reachable and 5XX builds.
- **Catalog staleness**: cached data can lag by up to a day. → Curated data changes rarely; on-demand revalidation beyond user retry is a follow-up.
- **Error fallback accidentally cached**: catching inside the cached loader would persist failure. → Keep catches outside the cached function and verify a retry can recover.
- **Breaking `StatusLabel` variant rename**: consumers of `on-sale`/`sold-out` must migrate. → Only one in-repo consumer; the wrapper changes cover it in the same change.
- **Root layout briefly signed out**: Suspense lets the shell render before session resolution. → Matches existing `AuthHydrator` behavior; no hydration mismatch.
- **Auth opt-outs hide regressions**: deferred routes are not validated in this change. → TODO comments mark them for a later PR.
- **`ofetch` does not expose Next fetch options**: caching relies on the enclosing `'use cache'` boundary. → Keep all request APIs outside the cached function and return only serializable DTO data.

## Migration Plan

1. Update `packages/ui` and add the types workspace dependency, then migrate the web availability label and event row rendering.
2. Add the server-only catalog client and cached loader, switch the homepage to it, and delete the fixture module.
3. Wrap the four catalog-driven homepage regions in one `catchError` boundary, add a section-shaped fallback with a single shared retry action, and nest one `Suspense` skeleton around the catalog subtree.
4. Move the homepage and its colocated test into the `(home)` route group and add the `(home)/error.tsx` safety net.
5. Enable the Next config flags, add the four auth opt-outs, and isolate the root layout session read behind Suspense.
6. Update tests, run the web test/typecheck tasks, and run `next build` both with the API reachable and with a 5XX response.
7. Verify the homepage shell, cached content, section fallbacks, and retry in `next dev`.

Rollback is a straightforward revert: no data migration, no persisted schema change, and cached catalog entries expire within a week.
