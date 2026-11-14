# web-application Specification

## Purpose

Provide a Next.js frontend application in the monorepo as the user-facing web entrypoint.

## Requirements

### Requirement: Next.js app exists at the designated path
The system SHALL include a Next.js application located at `apps/web` within the monorepo workspace.

#### Scenario: Frontend application path is initialized
- **WHEN** the monorepo scaffold is created
- **THEN** `apps/web` contains a Next.js application with its own package manifest and framework configuration

### Requirement: Web app participates in workspace workflows
The `apps/web` application SHALL be runnable and verifiable through workspace-managed scripts/tasks defined for the monorepo.

#### Scenario: Developer starts the web app from the workspace
- **WHEN** a developer runs the documented workspace or app-level development task for `apps/web`
- **THEN** the Next.js development server starts using the app's configured scripts

### Requirement: Web app can consume shared type contracts
The `apps/web` application SHALL be able to import TypeScript types from `packages/types` as part of the workspace setup.

#### Scenario: Frontend imports a shared type
- **WHEN** `apps/web` source imports a type exported by `packages/types`
- **THEN** TypeScript can resolve and type-check the import within the workspace configuration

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

### Requirement: Web app validates shared contract data at runtime
The `apps/web` application SHALL validate booking summary data with the schema exported by `@ticket-booking/types` before rendering it, so only contract-compliant values are displayed.

#### Scenario: Valid booking data is rendered
- **WHEN** the web app receives a booking summary that satisfies the shared contract
- **THEN** the validated booking summary is rendered on the page

#### Scenario: Invalid booking data is not rendered
- **WHEN** the web app receives a booking summary that violates the shared contract
- **THEN** validation fails and the invalid value is not rendered as a successful booking summary

#### Scenario: Schema import resolves in the web build
- **WHEN** the web app builds or type-checks source that imports a booking schema from `@ticket-booking/types`
- **THEN** the schema import resolves and the app compiles successfully
