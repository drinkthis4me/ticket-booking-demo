# Design

## Context

See `proposal.md` for motivation. Current state that shapes the approach:

- `packages/types` is ESM (`"type": "module"`) with `main`/`types`/`exports` all pointing at `dist/index.js` and `dist/index.d.ts`.
- `build` currently runs `tsc -p tsconfig.json`, which emits `index`, `booking`, `users`, and `auth` JavaScript/declaration/map files into `dist`.
- `tsconfig.json` extends `@ticket-booking/typescript-config/library.json` (`NodeNext`, `composite`, `declaration`, `declarationMap`, `sourceMap`) and overrides `rootDir`/`outDir`.
- `tsdown ^0.23.7` is already a dev dependency and is recorded in `pnpm-lock.yaml`; it is not referenced by any script or config.
- `src/index.ts` is a barrel re-exporting three modules with extensionless specifiers; `src/auth.ts` imports `./users` without an extension. TypeScript resolves these through Bundler module resolution, and Rolldown resolves them at build time.
- Runtime dependency: only `zod`. `apps/web` and `apps/server` import from the package root only; no deep `dist/*` imports exist.
- Turborepo's `build` task already caches `dist/**`, and `typecheck` depends on `^build`.

## Goals / Non-Goals

**Goals:**

- One bundled ESM entry (`dist/index.js`) plus a bundled declaration file (`dist/index.d.ts`) and maps.
- Keep `tsc` responsible for type checking only, so type errors still fail the pipeline independently of bundling.
- Keep the public package contract byte-for-byte compatible from a consumer's perspective: same package name, same root import, same exported schemas/types, `zod` still a runtime dependency.
- Keep the build deterministic and clean so removed source modules do not leave stale files in `dist`.

**Non-Goals:**

- Adding CJS output, multiple entry points, minification, or `exports` generation.
- Changing package contents, schemas, or consumer code.
- Applying tsdown to `packages/ui` or either app.
- Publishing the package or introducing versioning.

## Decisions

### 1. Single ESM bundle from `src/index.ts`

`tsdown.config.ts`:

```ts
import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  platform: "neutral",
  target: "es2022",
  dts: { sourcemap: true },
  sourcemap: true,
  clean: true,
});
```

`package.json` already declares the `types` field, so declarations are enabled; setting `dts` explicitly keeps intent visible in the config. `clean: true` deletes the previous `tsc` per-module output before writing the bundle.

**Alternative considered:** `unbundle: true` to preserve the current one-file-per-module output. Rejected because the package's only supported entry is the root and the current layout leaks internal module structure; bundling is the point of the change. **Alternative considered:** multiple entries (`index`, `booking`, `users`, `auth`). Rejected because `exports` does not expose them, so they would be unsupported duplicates.

### 2. `platform: "neutral"`, target ES2022

The package runs in both a NestJS process and Next.js (server rendering today, potentially a client component later). It uses no Node built-ins, so `neutral` avoids Node-specific assumptions while still resolving `zod` through its `exports` field. `es2022` matches the current `tsconfig` target, so emitted syntax does not change.

**Alternative considered:** the default `node` platform. Rejected because it unnecessarily frames a universal contract package as server-only. **Alternative considered:** `browser`. Rejected because the server also consumes the package and the code has no browser-specific branches.

### 3. Keep `zod` external

tsdown auto-externalizes `dependencies`, so `zod` remains an `import { z } from "zod"` in `dist/index.js` and a normal runtime dependency of the package. No bundling directive is required.

**Alternative considered:** `deps.neverBundle: ["zod"]` to make it explicit. Rejected as redundant; the default behavior is already correct and documented. If a future dependency must be inlined, `alwaysBundle` can be added then.

### 4. Convert `tsconfig.json` to type-check-only

Set `noEmit: true` and remove `rootDir`/`outDir` (tsdown owns emit). Keep `declaration`/`declarationMap` so the dts plugin can emit declaration maps, and keep `sourceMap` unset for `tsc` since it no longer emits. `composite` stays inherited. Switch `module`/`moduleResolution` to `Preserve`/`Bundler` so extensionless relative imports type-check, and set `allowJs: false` to avoid the inherited `allowJs` clash with `isolatedDeclarations`. Keep `isolatedDeclarations: true` so tsdown selects its oxc-based declaration generator; exported schemas carry explicit `z.Zod*` annotations to make them isolated-declaration compatible. The `typecheck` script remains `tsc -p tsconfig.json --noEmit`.

**Alternative considered:** leave the emit options in place and rely on the CLI `--noEmit` override. Rejected because a config that claims to emit to `dist` while another tool writes there is misleading and can produce accidental `tsc` output if someone runs `tsc -p tsconfig.json`. **Alternative considered:** a separate `tsconfig.build.json`. Rejected because only one consumer of the config remains (type checking) once emit moves to tsdown.

### 5. Do not rewrite `package.json` exports

Keep `main`, `types`, and `exports` pointing at `dist/index.js` / `dist/index.d.ts`, and do not enable tsdown's `exports` generation. The output names already match the declared contract, and hand-written exports avoid churn in a private package.

**Alternative considered:** `exports: true` to generate the field. Rejected because it adds no value while the entry names are fixed and could reorder or reshape the field unnecessarily.

### 6. Verify through package build, consumers, and tests

Verification sequence: package `build` → inspect `dist` contains only the bundle, declaration, and maps → package `typecheck` and `test` → `apps/server` and `apps/web` build/typecheck → root `build`, `typecheck`, `test`, `lint`, `format`. Consumer builds are the real proof that the bundled output and declarations resolve the same way as before.

### 7. Package documentation lives in `packages/types/README.md`

Document the build model (tsdown bundles emit, `tsc` type-checks) in a new package-local `packages/types/README.md`, following the existing `packages/ui/README.md` convention, rather than expanding the root README. The package README is where someone changing or consuming the package looks first.

**Alternative considered:** update the shared-types section of the root `README.md`. Rejected because the root file is already a workspace overview and the bundling details are package-specific.

## Risks / Trade-offs

- **Bundled declarations lose per-module paths** → expected, since deep imports were never exported; confirmed the single `index.d.ts` still exports every schema and type.
- **Declaration bundling mishandles extensionless relative imports** → verified `Bundler` module resolution type-checks them and Rolldown bundles them; `dist/index.d.ts` exports `bookingStatusSchema`, `bookingSummarySchema`, `createUserSchema`, `signUpSchema`, `signInSchema`, and their inferred types.
- **`platform: "neutral"` fails to resolve a dependency without an `exports` field** → only `zod` is imported and it has `exports`; if a future dependency needs `main`, switch to `node` or configure `inputOptions.resolve.mainFields`.
- **Stale `tsc` files remain in `dist`** → `clean: true` removes them; verify the directory after the first build.
- **Source maps point at a bundle instead of individual modules** → maps are still emitted for the bundle and declarations; acceptable for a thin re-export package.
- **Windows/Rolldown native binary issue** → tsdown is already installed for the workspace; run the package build early and surface any platform-specific failure before touching consumers.

## Migration Plan

1. Add `tsdown.config.ts`, update the `build` script, and make `tsconfig.json` type-check-only.
2. Remove the existing `dist`, run the package build, and confirm the bundle, declaration, and maps export the same public surface.
3. Run package typecheck/tests, then app builds/type-checks, then root build/typecheck/test/lint/format.
4. Create `packages/types/README.md` covering how `dist` is produced.

Rollback: restore the `tsc` build script, delete `tsdown.config.ts`, restore the emit options in `tsconfig.json`, rebuild, and delete the package README. No consumer or data migration is involved.
