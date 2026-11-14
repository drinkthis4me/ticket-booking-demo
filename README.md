# Ticket Booking Demo

This project is a Turborepo monorepo. Scaffold contains:

- `apps/web`: Next.js frontend
- `apps/server`: NestJS backend
- `packages/*`: shared packages used by both apps

## Prerequisites

- Node.js `26.x`
- pnpm `^12.18.0`

## Setup

### Installation

Install dependencies from the repository root:

```bash
pnpm install
```

### Env

Create a `.env` file in `apps/server`.

Set `DATABASE_URL` postgres connection string. See [.env.example](./apps/server/.env.example).

### Docker Containers

This project uses PostgreSQL and Redis. Run the command to build images and start the container.

```bash
docker compose up \
    -f infrastructure/docker-compose-dev.yaml \
    --env-file apps/server/.env \
    -d
```

## Workspace Commands

Run from the repository root:

```bash
# Start dev tasks across workspace projects (persistent tasks)
pnpm dev

# Build all packages/apps
pnpm build

# Type-check all packages/apps
pnpm typecheck

# Lint all packages/apps
pnpm lint

# Format all packages/apps
pnpm format
```

You can also run Turbo directly:

```bash
pnpm exec turbo run build
pnpm exec turbo run typecheck
pnpm exec turbo run lint
pnpm exec turbo run format
pnpm exec turbo run quality
```

## Project-level Commands

```bash
# Web app
pnpm --filter @ticket-booking/web dev
pnpm --filter @ticket-booking/web build
pnpm --filter @ticket-booking/web typecheck

# Server app
pnpm --filter @ticket-booking/server dev
pnpm --filter @ticket-booking/server build
pnpm --filter @ticket-booking/server typecheck

# Shared types package
pnpm --filter @ticket-booking/types build
pnpm --filter @ticket-booking/types typecheck
```

## URLs

Important URLs when starting the apps in dev.

```
# Web app
http://localhost:3000

# Server
http://localhost:3001

# PostgreSQL DB
http://localhost:5432

# Redis
http://localhost:6379
```

## Notes

- Shared contracts are exported from `@ticket-booking/types` (`packages/types`) and imported by both `apps/web` and `apps/server`.
- Shared UI primitives, shadcn/ui theme tokens, and shadcn/ui configuration live in `@ticket-booking/ui` (`packages/ui`). Each app owns its Tailwind entry point and scans the package source. See [packages/ui/README.md](./packages/ui/README.md) for import paths and how to add components.
- Turborepo task pipelines are configured in `turbo.json`.
- Workspace members are defined in `pnpm-workspace.yaml` (`apps/*`, `packages/*`).
- A baseline TypeScript config is provided in `packages/typescript-config/base.json`.
