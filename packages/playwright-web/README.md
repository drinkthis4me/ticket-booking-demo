# @ticket-booking/playwright-web

E2E testing with Playwright.

## Setup

Copy `.env.example` to `.env`.

## Config

Playwright is setup to launch `apps/web` and `apps/server` dev server before testing.
Make sure docker container is running as well.

Currently only one project that tests against chromium.

## Command

```
# Run all tests
pnpm run e2e
```
