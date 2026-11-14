# Design

## Context

See `proposal.md` for motivation. Current constraints that shape the approach:

- `apps/web` is Next.js `16.4.6` with React `19.1.1`, App Router source under `app/`, and `moduleResolution: "Bundler"` from the shared TypeScript config.
- `apps/web` has no Tailwind, PostCSS, or application stylesheet today. `next.config.ts` already uses `transpilePackages` for `@ticket-booking/types`.
- pnpm workspaces already include `packages/*`, so a new `packages/ui` directory becomes a workspace member without changing `pnpm-workspace.yaml`.
- Turborepo `typecheck` depends on `^typecheck`, so a package-level typecheck script is picked up automatically; `build` skips packages without a build script.
- The shadcn monorepo pattern puts components, styles, and the shadcn config in `packages/ui`, exposes subpath exports, and keeps a matching `components.json` in each workspace so the CLI routes files correctly.
- This repo uses `oxlint`/`oxfmt`, not ESLint/Prettier. The new package should follow the existing lint/format commands rather than introducing a second toolchain.

## Goals / Non-Goals

**Goals:**

- One shared component and theme destination (`packages/ui`) for the workspace, with each consuming app owning its Tailwind entry point.
- Tailwind CSS v4 processed by the consuming app's build, including utilities used only inside shared components.
- `apps/web` consumes UI source directly, with no UI build artifact and no duplicated component source.
- shadcn CLI remains usable from `apps/web` and installs future primitives into `packages/ui`.

**Non-Goals:**

- A complete design system or component catalog beyond a baseline primitive set.
- Dark-mode toggle UI, theme switching, or next-themes integration.
- A test suite dedicated to `packages/ui`, publishing the package, or consuming it from `apps/server`.
- Migrating future ticket-booking screens beyond a proof-of-integration page.

## Decisions

### 1. Package layout follows the shadcn monorepo template

Create `packages/ui` with this shape:

```
packages/ui/
  components.json
  postcss.config.mjs
  package.json
  tsconfig.json
  src/
    components/       # shadcn primitives (button, card, ...)
    lib/utils.ts      # cn helper
    hooks/            # created only when a component needs one
    styles/globals.css
```

`package.json` exports subpaths rather than a single barrel:

```json
{
  "./globals.css": "./src/styles/globals.css",
  "./postcss.config": "./postcss.config.mjs",
  "./components/*": "./src/components/*.tsx",
  "./lib/*": "./src/lib/*.ts",
  "./hooks/*": "./src/hooks/*.ts"
}
```

This matches what the shadcn CLI generates and rewrites, so component code can import `@ticket-booking/ui/lib/utils` without an export-maintenance step. **Alternative considered:** a root `index.ts` barrel. Rejected because every new component would require editing the barrel and the shadcn CLI does not update it.

The package is `"type": "module"`, `"private": true`, and has `typecheck` (`tsc --noEmit`) with no `build` script.

### 2. Tailwind v4 entry is owned by the consuming app

`apps/web/app/globals.css` is the Tailwind entry for the web app:

```css
@import "tailwindcss";
@import "@ticket-booking/ui/globals.css";

@source "../**/*.{ts,tsx}";
@source "../../../packages/ui/src/**/*.{ts,tsx}";
```

- `packages/ui/src/styles/globals.css` contains only the shared shadcn theme tokens and base styles (`:root`, `.dark`, `@theme inline`). It has no `@import "tailwindcss"` and no `@source` directives.
- `@source` paths are relative to `apps/web/app/globals.css`. The app glob covers `apps/web`; the package glob makes Tailwind emit utility classes used only by shared components.
- `apps/web/app/layout.tsx` imports its local `./globals.css` once, so Tailwind, the shared theme, and both scan roots apply app-wide.
- The UI package still exports `@ticket-booking/ui/globals.css` so each consumer can import the shared theme from the same place.

**Alternative considered:** a package-owned `globals.css` that imports Tailwind and scans `apps/web`. Rejected because the consumer should own its Tailwind entry point and source scanning; the package then has no knowledge of which apps consume it, and adding a new app does not require editing the package.

### 3. PostCSS plugin dependency is owned by the UI package

`packages/ui/postcss.config.mjs` configures `@tailwindcss/postcss`. `apps/web/postcss.config.mjs` re-exports it via the package export:

```js
export { default } from "@ticket-booking/ui/postcss.config";
```

This keeps the PostCSS/Tailwind dependency versions in one package instead of duplicating them in every consumer. **Alternative considered:** duplicate `@tailwindcss/postcss` config and dependency in `apps/web`. Kept as a fallback if Next cannot resolve the re-export, but it increases version drift risk.

### 4. UI package is source-transpiled, not built

- No `dist` output and no `build` script in `packages/ui`.
- `apps/web/next.config.ts` adds `@ticket-booking/ui` to the existing `transpilePackages` array.
- TypeScript resolves the package through its `exports` using the app's existing `moduleResolution: "Bundler"`; no manual `paths` alias is required.
- `package.json` declares React and React DOM as peer dependencies (`^19`) so the app supplies a single React instance; the package keeps type-only dev dependencies for local `tsc`.

**Alternative considered:** a compiled package like `@ticket-booking/types`. Rejected for this change because a UI package needs a watch/build loop during development, while the user explicitly chose source transpilation.

### 5. Add a React library TypeScript config

Add `packages/typescript-config/react-library.json`:

```json
{
  "extends": "./base.json",
  "compilerOptions": {
    "lib": ["dom", "dom.iterable", "esnext"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "noEmit": true
  }
}
```

Add it to the `files` list in `packages/typescript-config/package.json`. `packages/ui/tsconfig.json` extends this config, includes `src`, and excludes `node_modules`.

**Alternative considered:** extending `nextjs.json`. Rejected because it enables the Next.js plugin and `jsx: preserve`, which are app concerns, and because the base config's `NodeNext` resolution is not appropriate for bundler-consumed source.

### 6. Both workspaces get consistent shadcn configuration

- `packages/ui/components.json`: style `radix-nova`, `rsc: true`, `tsx: true`, Tailwind `config: ""` (v4), `css: "src/styles/globals.css"`, `baseColor: "neutral"`, `cssVariables: true`, `iconLibrary: "lucide"`, aliases rooted at `@ticket-booking/ui/*`.
- `apps/web/components.json`: same style/base color/icon library; Tailwind `css` points to the app-owned entry `app/globals.css`; `ui` and `utils` aliases point at `@ticket-booking/ui/*`, while app-only components/hooks/lib use `@/*`.

Style and base color cannot be changed after components are generated, so this design fixes them now (`radix-nova`, neutral, lucide) based on the current shadcn monorepo template. **Alternative considered:** `new-york`/Radix classic. The current monorepo template and CLI defaults use `radix-nova`; choosing it keeps generated code aligned with the installed CLI version.

### 7. Baseline primitives are generated by the CLI

Run the shadcn CLI from `apps/web` to add `button` and `card`. The CLI installs them under `packages/ui`, rewrites imports to package exports, installs runtime dependencies into `packages/ui`, and generates `lib/utils.ts`. The package then exports at least one primitive for the web app's proof-of-integration page.

If the CLI cannot run in the environment, vendor the same component source and dependencies manually; the export map and `components.json` remain the source of truth. Review the generated diff rather than accepting config rewrites blindly.

### 8. Web app proof of integration

- Add `"@ticket-booking/ui": "workspace:*"` to `apps/web` dependencies.
- Import the app-owned `app/globals.css` (which imports the shared theme) in `app/layout.tsx`.
- Update `app/page.tsx` to render a `Button` (and optionally `Card`) imported from the package while keeping the existing shared `BookingSummary` example.
- No changes to `apps/server`, the database, or API contracts.

### 9. Verification is build-driven

- `pnpm install` links the new workspace package.
- `pnpm --filter @ticket-booking/ui typecheck` validates the package in isolation.
- `pnpm --filter @ticket-booking/web typecheck` validates cross-package imports.
- `pnpm --filter @ticket-booking/web build` proves Next transpiles the source and emits shared utility CSS.
- A dev-server smoke check confirms the shared button renders with theme tokens.
- Verify `packages/ui` has no `dist` directory and that the build did not require one.

## Risks / Trade-offs

- **Tailwind misses classes used only in `packages/ui`** → the consuming app's `globals.css` includes an explicit `@source` glob for `packages/ui/src`, plus a build check that CSS contains a utility used only by a generated component (e.g. the button variant class).
- **A consumer forgets the package `@source` or shared theme import** → document both in the package README and verify the production CSS contains shared-only utilities and theme tokens.
- **PostCSS re-export fails to resolve under Next/Turbopack** → fallback to a local `apps/web/postcss.config.mjs` with `@tailwindcss/postcss` installed in the app; keep the app-owned `globals.css` and shared theme stylesheet unchanged.
- **shadcn CLI writes to the wrong workspace or rewrites aliases incorrectly** → both `components.json` files use the same style and base color; inspect the diff; fall back to manual vendoring.
- **Duplicate React instances or version drift** → React/React DOM are peer dependencies; keep ranges aligned with `apps/web` and check the lockfile after install.
- **Style choice is effectively irreversible** → `radix-nova` and neutral are recorded here before any component is generated.
- **Server/client component boundary errors** → `rsc: true` lets the CLI add `"use client"` where needed; any future client-only primitive must keep that directive when exported.
- **Type-checking source with app-oriented libs** → the dedicated `react-library.json` config supplies DOM types and bundler resolution without the Next plugin.
- **App-only utility classes are pruned** → the app-owned stylesheet keeps its own `@source` glob for `apps/web` alongside the package glob.

## Migration Plan

1. Add the TypeScript config and `packages/ui` package, then install dependencies.
2. Generate the baseline primitives and verify exports/imports.
3. Wire `apps/web` (dependency, transpile, PostCSS re-export, app-owned `globals.css` with package `@source`, layout import, page usage).
4. Verify typecheck, production build, and a dev smoke render.
5. Rollback is additive: remove `packages/ui`, the web dependency/config/stylesheet import, the `react-library.json` addition, and rerun `pnpm install`. No data migration is involved.
