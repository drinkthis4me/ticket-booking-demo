# Proposal

## Why

The repository is currently an empty OpenSpec-initialized workspace with no application code or build tooling. Establishing a monorepo foundation now provides a clear, scalable structure for developing a Next.js frontend and NestJS backend together while enabling safe sharing of TypeScript contracts between them.

## What Changes

- Introduce a Turborepo-based monorepo workspace at the repository root.
- Add a Next.js application at `apps/web` as the frontend entrypoint.
- Add a NestJS application at `apps/server` as the backend entrypoint.
- Add a shared TypeScript package at `packages/types` for interfaces/types consumed by both apps to support end-to-end type safety.
- Define baseline workspace configuration for package management, task orchestration, and TypeScript project references/config sharing needed for cross-package type usage (exact tooling versions and scripts to be finalized during implementation within this architecture).

## Capabilities

### New Capabilities
- `monorepo-workspace`: Repository-level workspace structure and Turborepo/task orchestration for building, developing, and type-checking multiple apps/packages.
- `web-application`: Next.js frontend application hosted under `apps/web` as a workspace app.
- `server-application`: NestJS backend application hosted under `apps/server` as a workspace app.
- `shared-types`: Shared TypeScript contracts package under `packages/types` consumable by frontend and backend.

### Modified Capabilities
- None.

## Impact

- **Affected areas**: Root workspace files (e.g. package manager/workspace config, `turbo.json`, base TS config as needed), new `apps/web`, `apps/server`, and `packages/types` directories.
- **Dependencies/tooling**: Turborepo, Next.js, NestJS, TypeScript, and a workspace-capable package manager (assumption: npm/pnpm/yarn to be chosen at implementation; proposal does not mandate a specific one beyond workspace support).
- **APIs/systems**: No existing runtime behavior changes; establishes initial app/package boundaries and shared type contract surface for future features.
- **Assumptions**: Greenfield setup in an empty repo; no migration of existing apps/packages required.
