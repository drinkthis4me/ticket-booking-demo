# Spec Delta

## ADDED Requirements

### Requirement: Server validates shared contract data at runtime

The `apps/server` application SHALL validate booking summary data with the schema exported by `@ticket-booking/types` before returning it from the server, and SHALL fail the operation instead of returning data that does not satisfy the contract.

#### Scenario: Valid booking data is returned

- **WHEN** the server produces a booking summary that satisfies the shared contract
- **THEN** the validated booking summary is returned to the caller

#### Scenario: Invalid booking data is not returned

- **WHEN** the server produces a booking summary that violates the shared contract
- **THEN** validation fails and the invalid value is not returned as a successful booking response
