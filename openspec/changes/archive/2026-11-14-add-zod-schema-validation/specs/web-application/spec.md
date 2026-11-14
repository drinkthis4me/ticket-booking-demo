# Spec Delta

## ADDED Requirements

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
