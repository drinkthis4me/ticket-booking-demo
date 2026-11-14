# Design

## Context

See `proposal.md` for motivation and the specs for required behavior. Current constraints that shape the approach:

- `packages/types` is a compiled ESM package: `tsc` emits `dist/`, and `main`/`types`/`exports` all point at `dist`. `dist` is gitignored, so consumers resolve declarations only after the package has been built.
- The package extends `@ticket-booking/typescript-config/library.json` (`NodeNext`, `composite`, `declaration`, `strict`) and currently contains a single `src/index.ts` with `BookingSummary` and `BookingStatus`.
- Both `apps/web` and `apps/server` already declare `@ticket-booking/types` as a workspace dependency and import its types. `apps/web` also lists the package in `transpilePackages`.
- `apps/server` is NestJS and compiles its own `src` with `tsc`; `apps/web` is Next.js App Router, and the home page is currently a server component.
- Root Vitest projects are `apps/*` only, and `packages/types` has no test dependency or test script.
- Turborepo `build` depends on `^build`, but `typecheck` depends only on `^typecheck`, so app type-checks currently rely on an already-built `dist`.

## Goals / Non-Goals

**Goals:**

- One definition per contract that produces both the runtime validator and the TypeScript type.
- Existing public names and the single `@ticket-booking/types` import path stay valid.
- Runtime validation at the two places that already produce or render booking data.
- Fast, package-local tests for schema behavior, plus evidence that both apps still compile and pass their tests.

**Non-Goals:**

- A generic NestJS Zod validation pipe, request DTO schemas, or validating microservice payloads that are not part of the existing booking contracts.
- Converting `packages/types` to source-transpiled consumption or changing its build model.
- Changing the API wire format, database schema, or UI behavior.
- Publishing the package or adding versioning for the schemas.

## Decisions

### 1. Schemas live in a dedicated module and are re-exported from the root

Create `src/booking.ts` containing `bookingStatusSchema`, `bookingSummarySchema`, and the inferred `BookingStatus`/`BookingSummary` types. Keep `src/index.ts` as a barrel that re-exports the module.

```ts
import { z } from "zod";

export const bookingStatusSchema = z.enum(["pending", "confirmed", "cancelled"]);
export type BookingStatus = z.infer<typeof bookingStatusSchema>;

export const bookingSummarySchema = z.object({
  id: z.string().min(1),
  eventName: z.string().min(1),
  seats: z.number().int().positive(),
});
export type BookingSummary = z.infer<typeof bookingSummarySchema>;
```

**Alternative considered:** keep hand-written interfaces and add schemas beside them. Rejected because the two definitions can drift and one of the goals is a single source of truth. **Alternative considered:** keep everything in `src/index.ts`. Rejected because the package is expected to add more contracts; a per-domain module plus barrel keeps the public entry stable without turning the entry file into the schema catalog. The barrel preserves the current single-export-path contract.

The inferred types are structurally identical to the current declarations (`id: string`, `eventName: string`, `seats: number`, status union), so this is not a breaking type change for existing imports.

### 2. Zod v4 is a direct runtime dependency of the package

Add `"zod": "^4.6.7"` to `packages/types` `dependencies` (the registry currently resolves Zod 4.6.7). Consumers continue to import only from `@ticket-booking/types`; they do not need a direct `zod` dependency because they call methods on the exported schema objects.

**Alternative considered:** declare Zod as a peer dependency. Rejected because it forces every app to install Zod even when it only imports schemas. **Alternative considered:** make Zod a dev dependency and bundle or inline it. Rejected because the package is compiled by `tsc` without a bundler, and `dist/index.js` must have a resolvable runtime import.

pnpm resolves the runtime import from `packages/types/node_modules/zod` when `dist/index.js` runs, and TypeScript resolves declaration imports relative to the package as well. If Next's module resolution cannot follow that transitive dependency during build, the fallback is a direct `zod` dependency in `apps/web` (and, if needed, `apps/server`); the design keeps the schema import path unchanged either way.

### 3. Validation constraints are explicit and object parsing is non-strict

- `id` and `eventName` use `z.string().min(1)`.
- `seats` uses `z.number().int().positive()`.
- `BookingStatus` uses `z.enum(["pending", "confirmed", "cancelled"])`.

The summary object keeps Zod's default behavior, which strips unknown keys from the parsed result. **Alternative considered:** `.strict()` to reject unknown keys. Rejected for response contracts because additive fields on the server would then break validation. If future input DTOs need to reject unknown keys, those schemas can opt into strictness individually.

The new constraints are stricter than the previous compile-time-only contract (for example, `seats: 0` previously passed). That is intentional: invalid data should fail at the validation boundary. Existing sample data (`seats: 2`) satisfies the constraints.

### 4. Consumers validate at the point where shared data is produced or rendered

- `apps/server/src/app.service.ts`: wrap the returned literal with `bookingSummarySchema.parse(...)` inside `getSampleBooking()`. The controller and response shape stay unchanged; invalid data throws before a successful response is produced.
- `apps/web/app/page.tsx`: replace the `BookingSummary` type annotation on `sampleBooking` with `bookingSummarySchema.parse({...})`. The page remains a server component, so Zod runs during rendering on the server and is not added to the client bundle for this page.

**Alternative considered:** validate in controllers/components instead of the service/page module. Rejected because the service is the single producer of the sample summary and the page module is the single consumer; duplicating validation at both layers adds no coverage. **Alternative considered:** add a global NestJS validation pipe now. Rejected because the existing endpoints have no request DTOs to validate, so the pipe would be unused code; a future change can add it when request contracts exist.

### 5. Tests live outside `src` and run through the package's own script

Add `packages/types/test/booking.test.ts` and a `test` script (`vitest run`) plus a `vitest` dev dependency. Tests stay outside `src` so the build `include: ["src/**/*.ts"]` does not emit them into `dist`.

Coverage:

- valid summary and status parse successfully;
- empty `id`/`eventName`, zero/negative/fractional `seats`, and unknown statuses fail;
- unknown keys are stripped from the parsed output;
- `expectTypeOf` confirms the inferred types match parsed values.

Add `"packages/types"` to the root `vitest.config.mts` project list so `pnpm test:vitest` includes the package. The existing `apps/server` and `apps/web` tests continue to serve as integration evidence that validated data flows through both apps.

**Alternative considered:** put tests in `src/*.test.ts`. Rejected because the package's `tsc` build would emit test files into `dist` and pollute the package output. **Alternative considered:** use `packages/*` as the root Vitest glob. Rejected because `packages/ui` and `packages/typescript-config` have no tests, and an explicit entry keeps the test run deterministic.

### 6. Type-check ordering is fixed in Turborepo

Change `turbo.json` `typecheck.dependsOn` from `["^typecheck"]` to `["^typecheck", "^build"]` so `pnpm typecheck` builds dependency packages before dependents type-check. Without this, apps type-check against a missing or stale `packages/types/dist` after schema changes, since `dist` is gitignored.

**Alternative considered:** require a manual `pnpm --filter @ticket-booking/types build` before every app type-check. Rejected because root `pnpm typecheck` is documented as the workspace check and should be self-sufficient. `^build` only builds dependencies, so package-less steps such as `packages/typescript-config` remain no-ops.

### 7. Documentation states the schema/type relationship and build expectations

Update the root README notes and the shared-types section to show importing a schema and a type from the same entry, note that Zod is a runtime dependency of the types package, and state that `dist` must be rebuilt (or `pnpm build` run) before consumers resolve new exports. Keep command examples consistent with the existing README format.

## Risks / Trade-offs

- **Zod cannot be resolved from the compiled package under Next/Turbopack** → verify `pnpm --filter @ticket-booking/web build` and both app test suites; fall back to declaring `zod` directly in the affected app without changing schema imports.
- **Consumers type-check against a stale or missing `dist`** → add `^build` to the type-check pipeline and build the package before consumer verification.
- **Stricter constraints reject data that previously compiled** → record the constraints in the spec and design; sample data passes; adjust only if the domain later allows zero seats.
- **Unknown response fields are silently dropped** → document non-strict parsing; use strict schemas for future input contracts where unknown keys are errors.
- **Zod is shipped to the browser if schemas are imported by client components** → keep the current validation in a server component; note the cost for future client-side use.
- **A major Zod upgrade changes schema APIs or error shapes** → pin the range to Zod 4 (`^4.6.7`) and rely on package tests to catch behavior changes.
- **Duplicate Zod copies if apps later add their own version** → keep one range in the workspace and check the lockfile when adding dependencies.
- **Test files accidentally emitted by the build** → keep tests in `test/`, not `src/`, and confirm `dist` contains only `index`/`booking` outputs.

## Migration Plan

1. Add Zod and the schema module, rebuild the package, and confirm the emitted declarations expose both schemas and inferred types.
2. Update the server service and web page to parse shared booking data, then run app type-checks and tests.
3. Add package tests and include the package in the root Vitest projects; run the package and workspace test tasks.
4. Update the type-check pipeline and README, then run `pnpm build`, `pnpm typecheck`, `pnpm test`, `pnpm lint`, and `pnpm format`.

Rollback is additive: restore the hand-written type declarations, remove the schema module, Zod dependency, consumer `parse` calls, package test files, and pipeline/README edits, then rerun `pnpm install`. No database or wire-format migration is involved.
