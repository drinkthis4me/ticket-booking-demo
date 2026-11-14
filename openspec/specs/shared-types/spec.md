# shared-types Specification

## Purpose

Provide a shared TypeScript package for contracts used by both frontend and backend to maintain end-to-end type consistency.

## Requirements

### Requirement: Shared types package exists at the designated path
The system SHALL include a TypeScript package located at `packages/types` within the monorepo workspace.

#### Scenario: Shared package path is initialized
- **WHEN** the monorepo scaffold is created
- **THEN** `packages/types` contains a package manifest and TypeScript source/configuration for exported types

### Requirement: Shared package exports reusable TypeScript contracts
The `packages/types` package SHALL export TypeScript interfaces/types intended for consumption by other workspace projects.

#### Scenario: Consumer imports exported contract
- **WHEN** a workspace app imports from `packages/types`
- **THEN** the imported types are available for compile-time type checking in that app

### Requirement: Shared package is workspace-linkable
The `packages/types` package SHALL be configured so it can be added as a dependency of `apps/web` and `apps/server` through workspace package management.

#### Scenario: Apps declare dependency on shared types
- **WHEN** workspace dependencies are installed for the monorepo
- **THEN** `apps/web` and `apps/server` can declare and resolve `packages/types` as an internal dependency
