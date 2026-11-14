# Tasks

## 1. Workspace foundation

- [x] 1.1 Initialize root workspace configuration for a Turborepo monorepo (root package manifest, workspace member globs for `apps/*` and `packages/*`, and selected package manager lock/config) and verify workspace package discovery recognizes `apps/web`, `apps/server`, and `packages/types`.
- [x] 1.2 Add Turborepo configuration (`turbo.json`) and root scripts for core tasks (e.g. `dev`, `build`, `lint`, `typecheck` as applicable) and verify `turbo run` (or the chosen root command) resolves the configured pipeline without missing-task errors.
- [x] 1.3 Add baseline shared TypeScript configuration (e.g. root/base `tsconfig`) to support cross-package references/imports and verify TypeScript config files are present and parseable by the workspace tooling.

## 2. Shared types package

- [x] 2.1 Scaffold `packages/types` with package manifest, TypeScript config, and exported source (at least one placeholder shared interface/type) and verify the package can be type-checked/built according to its scripts.
- [x] 2.2 Configure `packages/types` for workspace consumption by apps (exports/entry points and internal dependency naming) and verify `apps/web` and `apps/server` can declare and resolve the package as a workspace dependency.

## 3. Frontend application

- [x] 3.1 Scaffold a Next.js application in `apps/web` with framework configuration and package scripts and verify the app's documented dev/build scripts run (or start) successfully in the workspace environment.
- [x] 3.2 Integrate `apps/web` with workspace tasks and shared types by importing at least one type from `packages/types` and verify `apps/web` type-check/build (or equivalent workspace task) succeeds with the internal import resolved.

## 4. Backend application

- [x] 4.1 Scaffold a NestJS application in `apps/server` with framework configuration and package scripts and verify the app's documented dev/build scripts run (or start) successfully in the workspace environment.
- [x] 4.2 Integrate `apps/server` with workspace tasks and shared types by importing at least one type from `packages/types` and verify `apps/server` type-check/build (or equivalent workspace task) succeeds with the internal import resolved.

## 5. Integration verification and documentation

- [x] 5.1 Run root-level workspace tasks for development/build/type-check (as configured) across all projects and verify Turborepo executes them for `apps/web`, `apps/server`, and `packages/types` with successful outcomes.
- [x] 5.2 Add or update repository documentation (e.g. `README.md` and/or `AGENTS.md` as appropriate during implementation) with verified setup and command instructions for install, dev, build, and type-check workflows and verify documented commands match the actual scripts/configuration.

## Workflow follow-up

- Archive the change after implementation and review are complete, then verify archived state with OpenSpec commands if requested.
