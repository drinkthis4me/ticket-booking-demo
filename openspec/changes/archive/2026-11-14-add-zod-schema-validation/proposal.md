# Proposal

## Why

Shared contracts in `packages/types` are compile-time only, so malformed data can still cross HTTP and microservice boundaries at runtime and reach the UI unnoticed. Making the shared contracts executable with Zod gives the workspace one source of truth for both static types and runtime validation.

## What Changes

- Add `zod ^4.6.7` as a runtime dependency of `@ticket-booking/types`.
- Replace the hand-written `BookingSummary` interface and `BookingStatus` union with Zod schemas; derive the exported types with `z.infer` so existing imports and names keep working.
- Add validation constraints to the contracts: non-empty `id` and `eventName`, positive-integer `seats`, and a `pending | confirmed | cancelled` status enum.
- Export the schemas from the package root alongside the inferred types, keeping `@ticket-booking/types` as the single public entry point.
- Validate the shared booking contract at runtime in `apps/server` before returning it and in `apps/web` before rendering it.
- Add package-level unit tests for valid and invalid contract data, and include `packages/types` in the root Vitest project list.
- Document schema imports, the source-of-truth relationship between schemas and types, and the build order required when consumers type-check against the compiled package.

Out of scope: a generic NestJS Zod validation pipe, new request/response DTOs beyond the existing contracts, converting the package to source-transpiled consumption, and validating unrelated microservice payloads.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shared-types`: Contracts are now Zod schemas that provide both runtime validation and inferred TypeScript types, with documented constraints and package-level test coverage.
- `server-application`: The server validates shared booking contract data at runtime before returning it.
- `web-application`: The web app validates shared booking contract data at runtime before rendering it.

## Impact

- **Package:** `packages/types` gains a runtime dependency, schema modules, tests, and a `test` script; its build output now emits runtime validation code.
- **Server:** `apps/server/src/app.service.ts` validates the booking summary it returns.
- **Web:** `apps/web/app/page.tsx` validates the sample booking before rendering.
- **Workspace:** root `vitest.config.mts`, `turbo.json` type-check ordering, README documentation, and `pnpm-lock.yaml` change.
- **Dependencies:** `zod` v4 becomes a runtime dependency of the shared types package; consuming apps do not need a direct `zod` dependency for this change.
- **API shape:** No wire-format or database change; constraints may reject data that previously passed only because of static typing.
- **Bundle:** Importing schemas into client components ships Zod to the browser; the current home page remains a server component.
