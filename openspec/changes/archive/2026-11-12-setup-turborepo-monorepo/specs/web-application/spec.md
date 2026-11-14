# Spec Delta

## Purpose

Provide a Next.js frontend application in the monorepo as the user-facing web entrypoint.

## ADDED Requirements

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
