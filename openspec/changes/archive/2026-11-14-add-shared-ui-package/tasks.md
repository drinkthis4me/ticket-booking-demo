# Tasks

## 1. Shared UI package scaffold

- [x] 1.1 Add `packages/typescript-config/react-library.json` with DOM libs, `module: ESNext`, `moduleResolution: Bundler`, `jsx: react-jsx`, and `noEmit`, then list it in the `files` array of `packages/typescript-config/package.json`; verify both JSON files parse and the `files` array contains the new config.
- [x] 1.2 Create `packages/ui/package.json` as a private, source-only workspace package named `@ticket-booking/ui` with `type: module`, a `typecheck` script, subpath exports for `globals.css`, `postcss.config`, `components/*`, `lib/*`, and `hooks/*`, React/React DOM peer dependencies, and the required type/dev dependencies; run `pnpm install` and verify the lockfile contains a `packages/ui` importer.
- [x] 1.3 Add `packages/ui/tsconfig.json` extending `@ticket-booking/typescript-config/react-library.json` with `include: ["src"]`; verify `pnpm exec tsc -p packages/ui/tsconfig.json --showConfig` reports bundler resolution, `react-jsx`, and `noEmit`.
- [x] 1.4 Add `packages/ui/src/lib/utils.ts` with the shadcn `cn` helper using `clsx` and `tailwind-merge`; verify `pnpm --filter @ticket-booking/ui typecheck` passes.
- [x] 1.5 Add `packages/ui/src/styles/globals.css` with only the shared shadcn theme tokens and base styles (no Tailwind import or `@source` directives); verify the file defines the tokens consumed by the baseline primitives.
- [x] 1.6 Add `packages/ui/postcss.config.mjs` using `@tailwindcss/postcss` and `packages/ui/components.json` using the `radix-nova` style, neutral base color, CSS variables, lucide icons, and `@ticket-booking/ui/*` aliases; verify both files parse and the `components.json` CSS path points at the shared theme stylesheet.

## 2. Baseline shadcn primitives

- [x] 2.1 Add `apps/web/components.json` with the same style, base color, and icon library as the UI package, Tailwind CSS path `app/globals.css`, `ui`/`utils` aliases at `@ticket-booking/ui/*`, and app-local aliases for components/hooks/lib; verify the JSON parses and the referenced CSS file exists.
- [x] 2.2 Run the shadcn CLI from the repo root (`pnpm dlx shadcn@latest add button card -c apps/web`) to install the baseline primitives; verify the components land under `packages/ui/src/components`, their internal imports use `@ticket-booking/ui/*`, and new runtime dependencies are recorded in `packages/ui/package.json`.
- [x] 2.3 Check every theme token and utility class used by the generated button and card against `packages/ui/src/styles/globals.css`; verify no referenced token (such as `primary`, `secondary`, `ring`, or `border`) is undefined, adding any missing tokens from the shadcn theming defaults.
- [x] 2.4 Document the UI package in the root README or `packages/ui/README.md` with its import paths, the source-transpiled (no build) behavior, and the command for adding future components; verify the documented import paths and commands match the package exports and `components.json`.

## 3. Web app integration

- [x] 3.1 Add `"@ticket-booking/ui": "workspace:*"` to `apps/web` dependencies and add `@ticket-booking/ui` to the existing `transpilePackages` array in `apps/web/next.config.ts`; run `pnpm install` and verify `@ticket-booking/ui/globals.css` resolves from the web workspace.
- [x] 3.2 Add `apps/web/postcss.config.mjs` re-exporting `@ticket-booking/ui/postcss.config`; verify the config module imports successfully from the web workspace and exports a PostCSS plugin configuration.
- [x] 3.3 Add `apps/web/app/globals.css` as the app-owned Tailwind entry (`@import "tailwindcss"`, import `@ticket-booking/ui/globals.css`, and `@source` globs for both `apps/web` and `packages/ui/src`), then import it once in `apps/web/app/layout.tsx`; verify there is no duplicate Tailwind import and the layout compiles.
- [x] 3.4 Update `apps/web/app/page.tsx` to render the shared `Button` and `Card` while preserving the existing `BookingSummary` example, and include at least one page-only utility class (for example `text-balance`) for source-scanning verification; verify `pnpm --filter @ticket-booking/web typecheck` passes.

## 4. Integration verification

- [x] 4.1 Run `pnpm typecheck` from the repository root; verify the run includes `packages/ui` and `apps/web` and completes without type errors.
- [x] 4.2 Run `pnpm --filter @ticket-booking/web build`; verify the build succeeds without a `packages/ui/dist` directory, the emitted CSS contains a utility used only by the UI package, and the emitted CSS contains the page-only utility class.
- [x] 4.3 Start `pnpm --filter @ticket-booking/web dev` and request the home page; verify a successful response renders the shared button markup with theme classes and no missing-style warnings.
- [x] 4.4 Run `pnpm lint` and `pnpm format`; fix any reported issues with the documented fix commands, then verify both checks pass.

## Workflow follow-up

- Archive the change after review and verification are complete.
