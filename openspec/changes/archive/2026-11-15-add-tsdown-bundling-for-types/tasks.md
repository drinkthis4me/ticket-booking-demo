# Tasks

## 1. Bundler configuration and build output

- [x] 1.1 Add `packages/types/tsdown.config.ts` exporting an ESM build from `src/index.ts` with `platform: "neutral"`, `target: "es2022"`, `dts: { sourcemap: true }`, `sourcemap: true`, and `clean: true`; verify `pnpm --filter @ticket-booking/types exec tsdown --version` reports 0.23.7.
- [x] 1.2 Change the `build` script in `packages/types/package.json` to `tsdown`; delete `packages/types/dist`, run `pnpm --filter @ticket-booking/types build`, and verify the output contains `index.js`, `index.d.ts`, and their maps with no `booking.js`, `users.js`, or `auth.js`.
- [x] 1.3 Convert `packages/types/tsconfig.json` to type-check-only (`noEmit: true`, no `rootDir`/`outDir`); run `pnpm --filter @ticket-booking/types typecheck` and verify it passes without writing to `dist`.
- [x] 1.4 Verify the bundled output still exposes the full public surface by importing `packages/types/dist/index.js` in Node and confirming `bookingSummarySchema`, `bookingStatusSchema`, `createUserSchema`, `signUpSchema`, and `signInSchema` are exported, and by confirming `index.d.ts` exports the same names plus `BookingSummary`, `BookingStatus`, `CreateUserDto`, `SignUpDto`, and `SignInDto`.

## 2. Package verification

- [x] 2.1 Run `pnpm --filter @ticket-booking/types test` and verify the existing schema suite passes against the bundled build.
- [x] 2.2 Re-run `pnpm --filter @ticket-booking/types build` twice and verify the second run succeeds and leaves no stale or duplicated files in `dist` (clean step verified).

## 3. Consumer integration

- [x] 3.1 Run `pnpm --filter @ticket-booking/server build` and `pnpm --filter @ticket-booking/server typecheck`; verify the server resolves `@ticket-booking/types` and `zod` with no source changes.
- [x] 3.2 Run `pnpm --filter @ticket-booking/web build` and `pnpm --filter @ticket-booking/web typecheck`; verify the web app resolves the bundled package and declarations with no source changes.
- [x] 3.3 Run the server and web test suites (`pnpm --filter @ticket-booking/server test`, `pnpm --filter @ticket-booking/web test`) and verify both pass against the bundled package.

## 4. Documentation and workspace integration

- [x] 4.1 Create `packages/types/README.md` documenting that the package is bundled by tsdown, what `dist` contains, that `tsdown` owns emit while `tsc` is type-check-only, and the package build/typecheck/test commands; verify the documented commands match `packages/types/package.json`.
- [x] 4.2 Run `pnpm build` and `pnpm typecheck` from the repository root; verify Turborepo still builds the types package before app type-checks and that the cached `dist/**` output is reused as configured.
- [x] 4.3 Run `pnpm test` (or `pnpm test:vitest`) from the root and verify the types package suite still runs alongside both app suites.
- [x] 4.4 Run `pnpm lint` and `pnpm format`; fix any reported issues with `pnpm lint:fix` / `pnpm format:fix`, then verify both checks pass.

## Workflow follow-up

- Archive the change after review and verification are complete.
