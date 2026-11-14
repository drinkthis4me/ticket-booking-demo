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

### Requirement: Shared contracts are defined by runtime-validating schemas
The `packages/types` package SHALL define each shared booking contract as a Zod schema and SHALL derive the exported TypeScript type from that schema, so the runtime validator and the static type cannot diverge.

#### Scenario: Exported type matches schema output
- **WHEN** a consumer imports `BookingSummary` or `BookingStatus` from `@ticket-booking/types`
- **THEN** the imported type is the type inferred from the corresponding exported schema and matches the value returned by successful validation

#### Scenario: Schema change updates the type
- **WHEN** a developer changes a field or constraint in a shared schema
- **THEN** the exported type reflects that change without editing a separate hand-written declaration

### Requirement: Booking contracts enforce field constraints
The booking summary schema SHALL require a non-empty `id`, a non-empty `eventName`, and a positive-integer `seats` value, and the booking status schema SHALL accept only `pending`, `confirmed`, or `cancelled`.

#### Scenario: Valid booking summary is accepted
- **WHEN** a booking summary with a non-empty id, non-empty event name, and positive integer seat count is validated
- **THEN** validation succeeds and returns the booking summary

#### Scenario: Invalid booking summary is rejected
- **WHEN** a booking summary contains an empty id, an empty event name, or a seat count that is zero, negative, or fractional
- **THEN** validation fails and reports the offending field

#### Scenario: Unknown booking status is rejected
- **WHEN** a value other than `pending`, `confirmed`, or `cancelled` is validated as a booking status
- **THEN** validation fails

#### Scenario: Unknown properties are removed
- **WHEN** a booking summary containing additional properties is validated
- **THEN** validation succeeds and the parsed result contains only the contract fields

### Requirement: Package exports schemas and inferred types from its public entry point
The `packages/types` package SHALL export the booking schemas and their inferred types from the package root so consumers do not import internal source or build paths.

#### Scenario: Consumer imports a schema at runtime
- **WHEN** a workspace app imports a booking schema from `@ticket-booking/types`
- **THEN** the import resolves to the package's declared entry point and the schema can validate data at runtime

#### Scenario: Consumer imports an inferred type
- **WHEN** a workspace app imports `BookingSummary` or `BookingStatus` as a type from `@ticket-booking/types`
- **THEN** TypeScript resolves the type through the package's declared types entry

### Requirement: Shared schema behavior is covered by package tests
The `packages/types` package SHALL include automated tests for successful validation, constraint failures, status rejection, and inferred type compatibility, and those tests SHALL run through the package's test script.

#### Scenario: Package test suite passes
- **WHEN** a developer runs the package test script
- **THEN** all schema validation tests execute and pass

#### Scenario: Invalid input coverage is verified
- **WHEN** the test suite runs
- **THEN** at least one test asserts that invalid contract data fails validation
