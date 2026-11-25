# Proposal

## Why

The homepage still reads a hard-coded fixture while the server now exposes `GET /api/v1/catalog` with DTOs, so displayed counts, prices, and statuses can drift from the real catalog. The lifecycle contract has also changed from `eventStatus` to `eventLifecycle`, and the shared `StatusLabel` still exposes ad-hoc variants that cannot express the new lifecycle/availability matrix.

## What Changes

- Replace the homepage fixture with `GET /catalog` data validated by `eventCatalogSchema` and rendered directly as DTOs from `@ticket-booking/types`.
- Cache the curated catalog with `'use cache'` plus `cacheLife('days')` through a new server-only `ofetch` instance. The request is public and must not read cookies, headers, or use `serverApiRequest`.
- Derive the total and per-category counts from `categories[].eventCount`, hide the price block entirely when `ticketing.startingPriceMinor` is absent, and fall back the hero to `featuredEvent ?? events[0] ?? announcements[0]`.
- Render an empty Concrete media slot with no caption when the catalog supplies no hero item at all.
- Enable Cache Components for `apps/web`. Keep validation active for the root layout and homepage by isolating the root session read behind `<Suspense>`, and opt only the four `(auth)` pages out with `instant = false`.
- **BREAKING** Revamp shared `StatusLabel` variants from ad-hoc `on-sale`/`sold-out` values to exact DTO values: lifecycle `upcoming`, `ongoing`, `ended`, `cancelled` and ticketing `not_available`, `available`, `low`, `sold_out`, `temporarily_unavailable`.
- Rewrite the fixture-backed `AvailabilityLabel` to take `TicketAvailabilityDto` plus an optional on-sale date and render below the venue in each event row.
- Remove `apps/web/src/features/home/lib/catalog.ts` and update the affected web tests.
- Move the homepage route and its colocated test into `app/(home)` while preserving `/`, and add `app/(home)/error.tsx` as a last-resort safety net for unexpected errors outside the catalog boundary.
- Follow `apps/web/DESIGN.md` for the homepage's visual language: the paper/ink palette, Archivo type tokens, 4px spacing scale, 5/7 hero split, ruled event rows, text-only category tabs, borderless editorial cards, square surfaces, and no shadows, pills, gradients, or shimmer.

### Design-language exceptions retained

These choices were approved earlier and remain in force even where they differ from `apps/web/DESIGN.md`:

- `EventCard` omits the entire price/on-sale block when no starting price is published, instead of showing the on-sale-date fallback described in `DESIGN.md` §10.8.
- The catalog uses one static section-shaped skeleton rather than the generic “Loading events…” rule; it still reserves space and has no shimmer or animation.
- The catalog error fallback keeps four region slots and one shared “Try again”, using the documented Signal error label and plain copy rather than one primary action per region.
- `cancelled` remains Slate in `StatusLabel`, while `DESIGN.md` §10.13 uses Signal text for booking cancellations.
- “Just announced” remains before the trust strip, preserving the current page order instead of the `DESIGN.md` §11.1 order.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-application`: homepage catalog sourcing, cached rendering, event counts, price and status display, and Cache Components configuration.
- `shared-ui`: `StatusLabel` variant vocabulary and text-first status styling for the shared DTO contract.

## Impact

- `apps/web`: `next.config.ts`, root layout, home page and its colocated test moved into the `(home)` route group, new `(home)/error.tsx` safety net, home feature components and tests; adds a new server-only catalog API client and cached data function; removes the fixture module.
- `packages/ui`: `status-label.tsx` and a new workspace dependency on `@ticket-booking/types` so label variants are DTO-typed.
- `packages/types` and `apps/server`: unchanged by this change. The already-made `eventLifecycle` schema and mapper work is a prerequisite.
- A cold `next build` calls `GET /catalog`; catalog failures now degrade in place instead of taking down the site, while a reachable API is needed to verify successful prerendering.
- Deferred: all non-homepage routes keep explicit Cache Components opt-outs for a later PR.
