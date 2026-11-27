# @ticket-booking/playwright-web

E2E testing with Playwright.

## Setup

### Env

Env injects admin credentials (`ADMIN_EMAIL`/`ADMIN_PASSWORD`) to `auth.fixture.ts`.

Copy `.env.example` to `.env`.

### Database Seeding

`apps/server/prisma/seed.ts` contains the script that seeds a pool of 24 verified `e2e-NN@test.org` accounts (password `tickets123`). Auth-state fixtures sign in through the API as these accounts with a unique forwarded IP per request, so tests do not consume the shared admin account's sign-in rate-limit buckets. The single sign-in form test still uses `ADMIN_EMAIL`/`ADMIN_PASSWORD`.

Move to folder `<root>/apps/server` and run the command to seed the database:

```sh
pnpm prisma db seed
```

## Config

Playwright is setup to launch `apps/web` and `apps/server` dev server before testing.
Make sure docker container is running as well.

Tests run against two projects: desktop Chromium and Mobile Safari (iPhone 17).

## Command

```
# Run all tests
pnpm run e2e

# Run all tests without building the apps first
pnpm turbo e2e --only
```
