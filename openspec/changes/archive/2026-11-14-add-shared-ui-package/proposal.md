# Proposal

## Why

`apps/web` currently has no styling foundation, so upcoming ticket-booking screens would either duplicate Tailwind/shadcn/ui setup inside the app or hand-roll styling. Adding a shared UI package now gives the workspace one place for design tokens and reusable primitives, while the web app stays free to compose pages on top of it.

## What Changes

- Add a new private workspace package at `packages/ui` named `@ticket-booking/ui`, consumed as source (no separate UI build step) and transpiled by Next.js.
- Establish the Tailwind CSS v4 and shadcn/ui foundation inside `packages/ui`: shared theme tokens and base styles, `cn` utility, `components.json` for monorepo-aware CLI installs, and a small baseline set of primitives. Each consuming app owns its Tailwind entry point.
- Declare the package's public exports (components, utilities, and shared theme stylesheet) so consumers do not import from internal source paths.
- Make `apps/web` depend on `@ticket-booking/ui`, transpile it, own `app/globals.css` (Tailwind entry importing the shared theme and scanning `packages/ui`), import that stylesheet once in the root layout, and render at least one shared primitive on the home page as proof of integration.
- Add a matching `apps/web/components.json` so future shadcn/ui additions route components into `packages/ui` while app-level blocks stay in the web app.
- Document the package boundary and how to add components (root README and/or `packages/ui/README.md`).

Out of scope: building a complete design system, migrating every future screen, dark-mode polish, and applying the UI package to `apps/server`.

## Capabilities

### New Capabilities

- `shared-ui`: A reusable Tailwind CSS v4 + shadcn/ui package that owns design tokens, UI primitives, and styling exports for workspace consumers.

### Modified Capabilities

- `web-application`: The web app consumes shared UI components and the shared stylesheet, and its build transpiles the source-only UI package.
- `monorepo-workspace`: Workspace boundaries now include `packages/ui` as a shared package alongside `packages/types`, with cross-package styling support.

## Impact

- **New package:** `packages/ui` (manifest, TypeScript config, source components, stylesheet, shadcn config).
- **Web app:** `apps/web/package.json`, `next.config.ts`, `app/layout.tsx`, `app/page.tsx`, new `app/globals.css`, new PostCSS config, new `components.json`.
- **Workspace:** `pnpm-lock.yaml`, root README, and possibly `turbo.json` if UI type-checking is added.
- **Dependencies:** `tailwindcss` and `@tailwindcss/postcss` v4, plus shadcn/ui runtime dependencies used by installed primitives (e.g. `clsx`, `tailwind-merge`, `class-variance-authority`, `lucide-react`, and component-specific UI base packages).
- **No API or database impact.**
