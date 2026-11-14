# Design

## Context

See `proposal.md` (Why/What Changes). The repository is currently an empty OpenSpec-initialized workspace with no application code, package manifests, or CI/tooling. This change establishes an initial Turborepo monorepo containing a Next.js frontend (`apps/web`), NestJS backend (`apps/server`), and a shared TypeScript contracts package (`packages/types`).

## Goals / Non-Goals

**Goals:**
- Create a clear workspace layout (`apps/*`, `packages/*`) managed by Turborepo.
- Scaffold `apps/web` (Next.js) and `apps/server` (NestJS) as independent workspace apps with standard framework configs.
- Provide `packages/types` as the shared source of TypeScript interfaces/types for compile-time use by both apps.
- Configure baseline task orchestration (e.g. dev/build/lint/type-check as applicable) and TypeScript resolution so internal package imports work in local development.

**Non-Goals:**
- Implementing product/domain features, UI screens, or API business endpoints beyond framework scaffolds.
- Defining production deployment, infrastructure, CI/CD, authentication, or database architecture.
- Mandating a specific package manager in this proposal/design beyond requiring workspace-compatible dependency management (choice finalized during implementation).

## Decisions

### 1. Use Turborepo for workspace task orchestration
- **Decision**: Adopt Turborepo at the repository root with a `turbo.json` pipeline for common tasks.
- **Rationale**: Matches the requested architecture; provides simple caching/pipeline orchestration across apps and packages with low configuration overhead for a greenfield setup.
- **Alternatives considered**:
  - **Nx**: Strong generators/graphing but heavier abstraction than needed for an initial scaffold.
  - **Plain workspaces only**: Simpler dependency model but no built-in task pipeline/caching conventions.

### 2. Use `apps/*` and `packages/*` boundaries
- **Decision**: Place deployable/runnable applications in `apps/web` and `apps/server`, and reusable code in `packages/types`.
- **Rationale**: Common monorepo convention; makes ownership and dependency direction clear (apps depend on packages).
- **Alternatives considered**:
  - **Single-package repo**: Rejected; cannot cleanly separate frontend/backend/shared contracts.
  - **Different folder naming**: Possible, but `apps`/`packages` aligns with Turborepo defaults and user request.

### 3. Share contracts via `packages/types` (compile-time TypeScript package)
- **Decision**: Create `packages/types` exporting TypeScript types/interfaces consumed by both `apps/web` and `apps/server`.
- **Rationale**: Directly satisfies end-to-end type safety for shared contracts without runtime coupling. Initial scope focuses on type-only sharing; runtime validation/schema libraries can be added later if needed.
- **Alternatives considered**:
  - **Duplicate types per app**: Simple initially but drifts and breaks contract consistency.
  - **Code generation from OpenAPI/schema at setup time**: Stronger guarantees for API boundaries but adds tooling complexity beyond requested scaffold.

### 4. Baseline TypeScript/project configuration for internal imports
- **Decision**: Add workspace-aware TypeScript configuration (root/base config and package-level configs as needed) so apps can resolve `packages/types` via workspace linking.
- **Rationale**: Cross-package imports are a core requirement; configuration must be established with the scaffold to avoid broken type-checking.
- **Alternatives considered**:
  - **Relative path imports across apps/packages**: Fragile and bypasses package boundaries.
  - **Publish package to registry for local use**: Unnecessary overhead for monorepo-local development.

## Risks / Trade-offs

- **[Package manager ambiguity]** Proposal/design do not fix npm/pnpm/yarn → **Mitigation**: Choose a workspace-capable package manager during implementation and document exact install/run commands in repo docs/config.
- **[Framework scaffold drift from "latest" templates]** CLI generators evolve over time → **Mitigation**: Use current official scaffolding commands during implementation and record chosen versions/config in manifests/lockfile.
- **[Types-only sharing limits runtime safety]** Compile-time types do not validate runtime payloads → **Mitigation**: Acceptable for initial scaffold; consider adding runtime schema validation in a future change if API contracts require it.
- **[Task pipeline mismatch]** Initial `turbo.json` tasks may not perfectly match generated app scripts → **Mitigation**: Align pipeline task names with actual package scripts during implementation and verify with workspace runs.

## Migration Plan

- N/A (greenfield repository). Implementation will add new root/app/package files without migrating existing runtime systems.
- **Rollback strategy**: Revert the scaffold commit/change set to return to the prior empty OpenSpec workspace state.

## Open Questions

- Which package manager should be standardized for this repo (`pnpm`, `npm`, or `yarn`) given team/environment preferences? (Does not change required app/package boundaries; affects exact commands/lockfile.)
- Should `packages/types` emit build artifacts (e.g. compiled JS/d.ts) initially or be consumed as TypeScript source via workspace/transpile configuration? (Implementation detail to resolve based on chosen tooling defaults.)
