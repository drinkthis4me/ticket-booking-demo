# Spec Delta

## MODIFIED Requirements

### Requirement: Workspace defines app and package boundaries

The workspace SHALL organize source into `apps/web`, `apps/server`, and `packages/*` locations so applications and shared packages are discoverable as workspace members.

#### Scenario: Workspace members are present

- **WHEN** the monorepo is initialized according to this change
- **THEN** the repository contains workspace-managed projects at `apps/web`, `apps/server`, `packages/types`, and `packages/ui`

### Requirement: Workspace supports cross-package TypeScript development

The workspace SHALL provide baseline TypeScript and dependency configuration so workspace packages can be referenced by apps during local development and verification.

#### Scenario: Apps resolve internal workspace packages

- **WHEN** `apps/web` or `apps/server` depends on `packages/types` or `packages/ui`
- **THEN** the workspace resolves the internal package without manual file copying outside the workspace tooling
