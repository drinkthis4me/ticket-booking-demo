# Tasks

## 1. Schema package foundation

- [x] 1.1 Add `"zod": "^4.6.7"` to the `dependencies` of `packages/types/package.json`; run `pnpm install` and verify the lockfile records Zod and the `packages/types` importer lists it.
- [x] 1.2 Create `packages/types/src/booking.ts` with `bookingStatusSchema` (`pending | confirmed | cancelled`), `bookingSummarySchema` (non-empty `id` and `eventName`, positive-integer `seats`), and the `BookingStatus`/`BookingSummary` types inferred with `z.infer`.
- [x] 1.3 Replace the declarations in `packages/types/src/index.ts` with a re-export of `./booking`; run `pnpm --filter @ticket-booking/types build` and verify `dist/index.js`, `dist/booking.js`, and their declaration files export the schemas and inferred types from the package root.
- [x] 1.4 Run `pnpm --filter @ticket-booking/types typecheck` and verify the package compiles with `dist` containing no test files.

## 2. Schema test coverage

- [x] 2.1 Add `vitest` as a dev dependency of `packages/types` and a `"test": "vitest run"` script; run `pnpm install` and verify `pnpm --filter @ticket-booking/types exec vitest --version` resolves the package-local runner.
- [x] 2.2 Add `packages/types/test/booking.test.ts` covering valid summary/status parsing, empty `id`/`eventName`, zero/negative/fractional `seats`, unknown status values, unknown-key stripping, and inferred type compatibility; verify `pnpm --filter @ticket-booking/types test` passes.
- [x] 2.3 Add `"packages/types"` to the `test.projects` array in the root `vitest.config.mts`; run `pnpm test:vitest` and verify the package test file runs alongside the existing app projects.

## 3. Consumer integration

- [x] 3.1 Update `apps/server/src/app.service.ts` to import `bookingSummarySchema` and return `bookingSummarySchema.parse({...})` from `getSampleBooking()`, keeping the `BookingSummary` return type; verify `pnpm --filter @ticket-booking/server test` and `pnpm --filter @ticket-booking/server typecheck` pass.
- [x] 3.2 Update `apps/web/app/page.tsx` to build `sampleBooking` with `bookingSummarySchema.parse({...})` while preserving the existing card content and server-component behavior; verify `pnpm --filter @ticket-booking/web test` and `pnpm --filter @ticket-booking/web typecheck` pass.
- [x] 3.3 Confirm the schema import resolves from the compiled package in both apps by running `pnpm --filter @ticket-booking/server build` and `pnpm --filter @ticket-booking/web build`; verify neither build reports a missing module or type for `@ticket-booking/types` or `zod`.

## 4. Workspace pipeline and documentation

- [x] 4.1 Change `turbo.json` `typecheck.dependsOn` to `["^typecheck", "^build"]`; remove `packages/types/dist`, run `pnpm typecheck`, and verify the types package rebuilds before the apps type-check and the run passes.
- [x] 4.2 Update the root README shared-types notes with a schema import example, the schema-to-type relationship, Zod's runtime-dependency location, and the expected build/type-check behavior; verify the documented package exports and commands match `packages/types/package.json` and the workspace scripts.

## 5. Integration verification

- [x] 5.1 Run `pnpm build` then `pnpm typecheck` from the repository root; verify both succeed now that schemas are runtime exports.
- [x] 5.2 Run `pnpm test` and `pnpm test:vitest`; verify the package schema suite and both existing app suites pass.
- [x] 5.3 Run `pnpm lint` and `pnpm format`; fix any reported issues with the documented fix commands, then verify both checks pass.

## Workflow follow-up

- Archive the change after review and verification are complete.
