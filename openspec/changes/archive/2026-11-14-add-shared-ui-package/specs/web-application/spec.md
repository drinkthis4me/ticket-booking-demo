# Spec Delta

## ADDED Requirements

### Requirement: Web app consumes the shared UI package

The `apps/web` application SHALL declare a workspace dependency on `@ticket-booking/ui` and import shared primitives through the package's public exports instead of copying their source.

#### Scenario: Web page renders a shared primitive

- **WHEN** a developer opens the home page in `apps/web`
- **THEN** the page renders a primitive imported from `@ticket-booking/ui` with the package's styles applied

#### Scenario: Shared UI imports type-check in the app

- **WHEN** `apps/web` type-checks its source
- **THEN** imports from `@ticket-booking/ui` resolve with their TypeScript types

### Requirement: Web app loads shared UI styles through its build

The `apps/web` application SHALL own its Tailwind CSS v4 entry point, import the shared theme stylesheet from `@ticket-booking/ui`, and scan both its own source and `packages/ui` source.

#### Scenario: Production build emits shared styles

- **WHEN** `apps/web` is built for production
- **THEN** the output CSS includes Tailwind utilities used by both web app source and shared UI source

#### Scenario: Shared styles are applied globally

- **WHEN** the root layout imports the app's global stylesheet and renders any page
- **THEN** the shadcn/ui theme tokens and base styles from the shared stylesheet apply across the app

### Requirement: Web app supports source-transpiled workspace packages

The `apps/web` application SHALL support consuming workspace packages that ship TypeScript/TSX source without prebuilt output.

#### Scenario: Build succeeds with no UI build artifact

- **WHEN** `apps/web` is built while `packages/ui` has no `dist` output
- **THEN** Next.js transpiles the package source and the build completes successfully
