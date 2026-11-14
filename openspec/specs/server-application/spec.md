# server-application Specification

## Purpose

Provide a NestJS backend application in the monorepo as the server-side API entrypoint.

## Requirements

### Requirement: NestJS app exists at the designated path
The system SHALL include a NestJS application located at `apps/server` within the monorepo workspace.

#### Scenario: Backend application path is initialized
- **WHEN** the monorepo scaffold is created
- **THEN** `apps/server` contains a NestJS application with its own package manifest and framework configuration

### Requirement: Server app participates in workspace workflows
The `apps/server` application SHALL be runnable and verifiable through workspace-managed scripts/tasks defined for the monorepo.

#### Scenario: Developer starts the server app from the workspace
- **WHEN** a developer runs the documented workspace or app-level development task for `apps/server`
- **THEN** the NestJS application starts using the app's configured scripts

### Requirement: Server app can consume shared type contracts
The `apps/server` application SHALL be able to import TypeScript types from `packages/types` as part of the workspace setup.

#### Scenario: Backend imports a shared type
- **WHEN** `apps/server` source imports a type exported by `packages/types`
- **THEN** TypeScript can resolve and type-check the import within the workspace configuration

### Requirement: Server validates shared contract data at runtime
The `apps/server` application SHALL validate booking summary data with the schema exported by `@ticket-booking/types` before returning it from the server, and SHALL fail the operation instead of returning data that does not satisfy the contract.

#### Scenario: Valid booking data is returned
- **WHEN** the server produces a booking summary that satisfies the shared contract
- **THEN** the validated booking summary is returned to the caller

#### Scenario: Invalid booking data is not returned
- **WHEN** the server produces a booking summary that violates the shared contract
- **THEN** validation fails and the invalid value is not returned as a successful booking response
