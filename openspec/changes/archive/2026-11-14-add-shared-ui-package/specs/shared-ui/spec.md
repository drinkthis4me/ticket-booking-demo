# Spec Delta

## Purpose

Provide a shared Tailwind CSS v4 and shadcn/ui package that owns design tokens, styling entry points, and reusable React primitives for workspace applications.

## ADDED Requirements

### Requirement: Shared UI package exists at the designated path

The system SHALL include a private workspace package located at `packages/ui` with package name `@ticket-booking/ui`.

#### Scenario: Shared UI package is initialized

- **WHEN** workspace dependencies are installed for the monorepo
- **THEN** `packages/ui` is discovered as a workspace member and `apps/web` can resolve `@ticket-booking/ui`

### Requirement: Shared UI package exposes stable public entry points

The `packages/ui` package SHALL expose documented package exports for UI components, shared utilities, and the global stylesheet so consumers do not rely on internal source paths.

#### Scenario: Consumer imports a shared component

- **WHEN** `apps/web` imports a UI component from `@ticket-booking/ui`
- **THEN** the import resolves through a declared package export and TypeScript can type-check the component props

#### Scenario: Consumer imports the shared stylesheet

- **WHEN** `apps/web` imports the shared theme stylesheet from `@ticket-booking/ui`
- **THEN** the stylesheet is included in the app build and provides the shadcn/ui theme tokens and base styles, while the app supplies the Tailwind layers

### Requirement: Shared UI package provides a Tailwind CSS v4 and shadcn/ui foundation

The `packages/ui` package SHALL include shared shadcn/ui theme tokens and base styles for Tailwind CSS v4, a class-name utility, and shadcn configuration that targets the package as the component destination. The consuming app SHALL own the Tailwind entry point and scan the package source.

#### Scenario: Styling foundation is available

- **WHEN** a shared component uses Tailwind utility classes and theme tokens
- **THEN** the consuming app generates those classes by scanning `packages/ui` and renders them with the package's design tokens

#### Scenario: shadcn CLI targets the shared package

- **WHEN** a developer runs the shadcn CLI from `apps/web` to add a UI component
- **THEN** the component is installed under `packages/ui` and imports are rewritten to the package's public exports

### Requirement: Shared UI package is consumed as source

The `packages/ui` package SHALL be consumable as TypeScript/TSX source without requiring a separate build artifact before an app builds or type-checks.

#### Scenario: App builds without a UI build step

- **WHEN** `apps/web` is built or type-checked without running a build script for `packages/ui`
- **THEN** the app resolves and compiles the package's source components successfully

### Requirement: Shared UI package ships baseline primitives

The `packages/ui` package SHALL export at least one reusable React primitive that workspace apps can render without copying component source into the app.

#### Scenario: Web app renders a shared primitive

- **WHEN** `apps/web` renders the shared button primitive
- **THEN** the rendered element includes the component's expected markup, classes, and accessible attributes
