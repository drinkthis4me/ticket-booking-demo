# LiveTickets web app (`@ticket-booking/web`)

The consumer-facing Next.js 16 app in this monorepo. It renders the official box
office experience: discover events on the home page, and sign in, sign up, or
request a password reset through forms backed by the NestJS API.

This app is one workspace in the [Turborepo root](../README.md). The backend
lives in `apps/server`, and [DESIGN.md](./DESIGN.md) is the source of truth for
the visual language.

## What is implemented

- **Home page** — hero, category tabs, "On sale now" event rows, "Just
  announced" cards, and a trust strip.
- **Authentication** — sign-in, sign-up, and forgot-password pages using
  Server Actions, Zod validation, and shared form components.
- **Shared shell** — responsive header (navigation, search launcher, account
  menu) and footer (link groups and newsletter field) rendered by the root
  layout. The search launcher opens the standard dialog (full screen below
  `md`, centered panel above) that submits to `/events?search=…`; the `/events`
  page owns the only persistent search field.
- **API bridge** — same-origin browser requests through Next.js rewrites plus a
  server-only client that forwards session cookies for Server Components and
  Server Actions.

> The home page catalog is a typed fixture in
> `src/features/home/lib/catalog.ts`. Browse, event and venue details, seat
> selection, checkout, and ticket views are planned surfaces: their URLs are
> centralized in `src/lib/routes.ts`, but the pages do not exist yet.

## Tech stack

| Name                        | Description                                           |
| --------------------------- | ----------------------------------------------------- |
| Next.js 16                  | App Router framework (React 19)                       |
| TypeScript                  | Static typing                                         |
| Tailwind CSS                | Styling, with shared tokens from `@ticket-booking/ui` |
| @ticket-booking/ui          | Shared shadcn/ui primitives and style tokens          |
| @ticket-booking/types       | Shared Zod schemas and inferred types                 |
| @tanstack/react-form-nextjs | Auth form state management                            |
| ofetch                      | HTTP client for API calls                             |
| zod                         | Runtime schema validation                             |
| zustand                     | Client-side auth state mirror                         |
| D3                          | SVG seat map interaction                              |
| qrcode.react                | QR code rendering for tickets                         |
| Vitest + Testing Library    | Unit and component testing                            |

## Getting started

Prerequisites are documented in the [root README](../README.md): Node.js `26.x`
and pnpm `12.18.0`.

```bash
# From the repository root
pnpm install

# In apps/web, copy the example env file
cp .env.example .env
```

Start the NestJS API (and its database, per the root README) before using the
auth flows. Then run the web app:

```bash
pnpm --filter @ticket-booking/server dev
pnpm --filter @ticket-booking/web dev

# Or from the repository root, start both frontend and backend via Turbo
pnpm dev
```

The app is available at <http://localhost:3000>.

## Configuration

Environment variables are loaded from `.env`. Copy [`.env.example`](./.env.example)
to `.env` before running the app.

| Variable  | Required | Default                 | Description                                            |
| --------- | -------- | ----------------------- | ------------------------------------------------------ |
| `API_URL` | Yes      | `http://localhost:3001` | NestJS server URL used by rewrites and server requests |

`next.config.ts` rewrites same-origin `/api/*` calls to `API_URL`, so browser
code never needs to know the backend origin. Server-to-server calls build an
absolute `${API_URL}/api/v1` URL instead.

## Scripts

Run these from `apps/web` (or use `pnpm --filter @ticket-booking/web <script>`
from the root).

| Script            | Description                  |
| ----------------- | ---------------------------- |
| `pnpm dev`        | Start Next.js with Turbopack |
| `pnpm build`      | Production build             |
| `pnpm start`      | Serve the production build   |
| `pnpm typecheck`  | Type-check without emitting  |
| `pnpm test`       | Run Vitest once              |
| `pnpm test:watch` | Run Vitest in watch mode     |

## Routes

Pages that exist today:

| Path                           | Description                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------- |
| `/`                            | Home page.                                                                      |
| `/sign-in`                     | Sign in page.                                                                   |
| `/sign-up`                     | Create an account.                                                              |
| `/forgot-password`             | Request a password reset                                                        |
| `/verify-email?token=`         | Email verification page. Nestjs server send this link to newly registered user. |
| `/events`                      | Event list and search page.                                                     |
| `/events/:slugAndId`           | Event detail page.                                                              |
| `/events/:slugAndId/seats`     | Event seat map page. Interactive seat map and seat selection.                   |
| `/checkout/holds/:holdId`      | Ticket checkout and payment.                                                    |
| `/checkout/success/:bookingId` | Payment success and confirmation.                                               |
| `/tickets`                     | List of booked tickets.                                                         |
| `/tickets/:bookingId`          | Booking detail and e-tickets.                                                   |

Route handlers:

| Path                      | Description                                               |
| ------------------------- | --------------------------------------------------------- |
| `/api/auth/session/clear` | Clears a stale session cookie and redirects to `/sign-in` |

`src/proxy.ts` performs optimistic cookie checks:
it redirects visitors without a session away from `/my-tickets` and `/settings`,
and redirects signed-in users away from the auth pages. Session truth is
resolved server-side by the data access layer.

## Project structure

```text
src/app/                 App Router pages, root layout, and route handler
src/features/            Components, server actions, utils, etc. Grouped by feature.
src/components/          Shared components
src/lib/                 Shared utils
src/store/               Zustand store
src/proxy.ts             Request-time route guards
test/                    Test-only mocks (e.g. server-only)
DESIGN.md                Design language specification
vitest.config.mts        Vitest project configuration
```

## Architecture notes

- **Server-first rendering.** `src/app/layout.tsx` resolves the session on the
  server, seeds the client auth store with `AuthHydrator`, and renders the shared
  header and footer. Interactive widgets are client components.
- **Session.** The API issues a `__Host-sid` cookie. Server requests call `/me`
  to confirm it; a stale cookie is cleared through a Route Handler because
  Server Components cannot set response headers. The Zustand store is an
  in-memory mirror only — nothing is persisted in browser storage.
- **API access.** Use `apiRequest` (`src/lib/api/http.ts`) in client code and
  `serverApiRequest` (`src/lib/api/server-http.ts`) in Server Components and
  Actions. Request and response shapes come from `@ticket-booking/types`.
- **Styling.** `globals.css` imports the shared `@ticket-booking/ui` tokens;
  Archivo is loaded with `next/font/google`. The design is light-only.

## Testing

Vitest runs in a `happy-dom` environment with React Testing Library. Tests are
colocated with the code as `*.test.ts` / `*.test.tsx`, and the `server-only`
module is mocked from `test/__mocks__`.

```bash
pnpm test                                # from apps/web
pnpm test:watch
pnpm --filter @ticket-booking/web test   # from the repository root
pnpm test:web                            # root-level Vitest project
```
