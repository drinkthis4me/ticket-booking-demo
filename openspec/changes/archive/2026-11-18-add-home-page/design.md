# Design

## Context

- See `proposal.md` for motivation. The design system (tokens, type scale, grid utilities, and shared primitives) is already implemented and archived; the web app is a Next.js 16 App Router project with React 19, Tailwind v4, source-transpiled `@ticket-booking/ui`, and a happy-dom Vitest setup.
- `apps/web/src/app/page.tsx` is a one-line stub. There are no route-level components, no site chrome, and no events API.
- The server only exposes auth and user endpoints today. The Prisma seed is Taipei/TWD demo inventory, which conflicts with the design brief's US/USD sample content.
- `next.config.ts` already allows `images.unsplash.com`, and the app has no `public` assets.

## Goals / Non-Goals

**Goals:**

- Deliver §11.1 as a server-rendered page with reusable chrome, event listing components, and typed catalog fixtures.
- Make the listing components (`DateStamp`, `Price`, `AvailabilityLabel`, `EventRow`, `EventCard`) stable enough for browse, venue, and ticket surfaces to reuse.
- Match the responsive contract at 360, 768, 1024, and 1440px, with one H1, landmarks, keyboard-reachable tabs and rows, and no horizontal page scroll at 320px.
- Keep the page testable with pure formatting helpers and component tests that do not depend on the clock or network.

**Non-Goals:**

- Building `/events`, `/venues`, `/tickets`, `/sign-in`, or a search results page; header links declare those destinations for later changes.
- Adding an events API, database reads, or changing the seed; the catalog fixture is the only data source.
- Persisting newsletter sign-ups or implementing authentication.
- Adding new shared primitives to `packages/ui` unless a defect blocks the page.

## Decisions

### Typed catalog fixtures in `apps/web`

Add `src/lib/catalog.ts` with `Category`, `EventSummary`, `Announcement`, and `HomeCatalog` types plus a single `homeCatalog` export built from DESIGN.md §13.5. Types include ISO `startsAt`, venue timezone, `priceFromMinor`, optional `availability` (`low` | `sold-out`), optional numeric `seatsLeft` (not rendered on the home page), image URL and alt text, and category slug. Category counts and `totalEvents` come from the same module.

Rationale: a single typed seam makes the later API swap mechanical, avoids coupling the page to JSX literals, and lets tests assert counts and formatting. Alternatives considered: fetch the existing server (no events endpoint; would expand scope) and inline literals in the page (untestable, duplicated across sections).

### Server-first composition with two client islands

The page, rows, cards, hero, tabs, trust strip, header shell, and footer render as Server Components. Client islands are limited to:

- `CompactHeader`: the sub-768 menu/search sheet (Radix `Sheet` from `@ticket-booking/ui`).
- `NewsletterForm`: validates the email locally and shows an inline confirmation without a network call.

Rationale: design §15.6 asks for static sections to stay server-rendered and limits client work to interactive states. The header sheet and form are the only stateful controls on the page.

### Root layout owns site chrome

Move `SiteHeader` and `SiteFooter` into `apps/web/src/app/layout.tsx`, with `<body>` as a `min-h-screen` flex column and the page content wrapped in `<main id="main">`. Future surfaces inherit the chrome; the waiting room can opt out through a route group later.

Rationale: the header/footer are global, so duplicating them per page would drift. Alternative: render chrome inside `page.tsx` (simpler now, rework later). Non-goal pages keep the same header, which is consistent with §11.

### Navigation components instead of Radix Tabs for categories

Render category tabs as a `<nav aria-label="Categories">` of links with the count in Slate, `aria-current="page"` on the active category, a 1px Ash baseline, and a 2px ink underline for the active item. Do not use the shared Radix Tabs primitive, which models tab panels rather than links.

Rationale: §10.5 defines tabs as functional links. Alternative: Radix Tabs would add roving-tabindex and panel semantics that do not match navigation.

### Date, price, and availability helpers

Add `src/lib/format.ts` with pure helpers:

- `formatDateStamp(iso, timeZone)` → `{ weekday: "Sat", monthDay: "Mar 13" }`.
- `formatRowDate(iso, timeZone, now)` → `Sat, Mar 13`, appending the year when the event is more than 12 months away.
- `formatAnnouncementDate` for cards and `formatPrice(minor, currency)` for USD, where whole-dollar prices print `$64` and totals can print cents.
- All output uses `Intl.DateTimeFormat("en-US", …)` with the venue time zone and `font-variant-numeric` via `.tabular`.

Rationale: the date stamp is the brand signature and repeats on later surfaces; central helpers keep it identical. Alternatives: format inside JSX (untestable) and browser-local time (`Intl` with no `timeZone`, wrong for out-of-state users).

### Media frame with a server-side fallback

`MediaFrame` accepts an optional `src`, `alt`, `ratio` (`hero` 16:9 wide / 4:3 compact, `card` 3:2), and `sizes`. When `src` is absent it renders the Concrete field with the date stamp in Brand Ink, bottom-left, with no icon. When present it renders `next/image` with `fill`, a pre-reserved aspect ratio, `sizes`, and `priority` only for the hero.

Rationale: matches §8.1 and §15.6 and prevents layout shift. Runtime image failures are not caught in v1; the source is controlled fixture data. Alternative: a client `onError` fallback adds hydration cost to every image slot.

### Unsplash imagery through one catalog field

Hero and card images use `images.unsplash.com` URLs stored in the catalog with descriptive alt text. URLs are centralized so swapping to committed assets later touches one module. The hero is the only priority image; everything else lazy-loads with reserved space.

Rationale: the host is already whitelisted and the user chose Unsplash. Trade-off: external availability and licensing review (see risks).

### Layout and styling recipe

- Page shell: `.page-container`; hero uses `.grid-12` with copy `lg:col-span-5` and media `lg:col-span-7`, stacked below `md`, 4/4 at `md`.
- Section rhythm: 64px compact / 96px wide between sections; heading-to-content 24/32.
- Header: 56px compact, 64px from `md`, sticky `top-0 z-20`, opaque paper, 1px Ash bottom rule. Wordmark 20px compact / 24px wide; wide search field 320px with a visible 12px label; compact menu and search are icon buttons with 44px targets and `aria-label`s.
- Rows: 80px compact / 88px wide, 1px Ash top rule, 56px thumbnail (48px compact), 64px date column (48px compact), price column 120px right-aligned. Hover uses Concrete plus title underline; focus is an inset 2px ink outline.
- Cards: no border or background; 3-up `lg`, 2-up `md`, 1-up compact; 3:2 media; title underline on hover only.
- Footer: `bg-brand-ink text-paper`, four groups 3 columns wide / 2 at `md` / stacked compact, inverse newsletter field (transparent fill, Mist border, paper text and focus ring), legal line 12px Mist.
- Trust strip: three items with 1px Ash top rules; stacked compact.
- Use only the existing `.type-*`, `.tabular`, `.page-container`, `.grid-12`, palette, and 4px spacing utilities; no arbitrary values, radius, shadow, gradient, or dark variants.

### Metadata and Next.js 16 conventions

Keep the layout's title and description, and add `viewport`/`themeColor: "#FAFBFC"` using the App Router's current metadata API. Before implementation, read the version-accurate guides under `node_modules/next/dist/docs/` (per `apps/web/AGENTS.md`) for `metadata`, `viewport`, `next/image`, and `next/font` instead of relying on training data.

### Testing strategy

- Unit-test `src/lib/format.ts` with a fixed `now` and explicit time zone.
- Component-test `page.tsx` with Testing Library in happy-dom: hero copy and single H1, category tab counts and `aria-current`, seven sample rows and their hrefs, availability text only where data provides it, card count, trust copy, footer groups, and image alt/fallback behavior.
- Assert no interactive row nests another link or button, and that each row exposes one accessible name.

## Risks / Trade-offs

- [Unsplash URLs can fail, change, or need licensing review] → Centralize URLs in the catalog, provide the designed fallback path, and treat the asset swap as a one-file change.
- [Header destinations 404 until later changes] → Keep hrefs consistent with the planned route map and document them in the tasks; do not add placeholder pages.
- [Fixture dates are in 2027 and formatting rules depend on “now”] → Inject `now` into date helpers and test with a fixed reference date; do not compute “past” styling on the home page.
- [Root-layout chrome constrains special pages] → Waiting room can move to a route group without changing the default layout when it is built.
- [Newsletter confirmation has no backend] → Copy states the sign-up outcome for the demo and the component is structured so a real POST can replace the local handler without changing the field contract.
- [Fixed counts (`275`, category totals) can disagree with visible rows] → Treat totals as catalog metadata and test that they come from the same module; rows are explicitly a subset.

## Migration Plan

Single new page plus layout chrome; no data migration. Ship with the fixture, verify with `pnpm --filter @ticket-booking/web typecheck`, `pnpm --filter @ticket-booking/web test`, `pnpm --filter @ticket-booking/web build`, and a 320–1920px visual pass. Rollback is reverting the page, layout, and new component/lib files.
