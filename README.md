# Ticket Booking Demo

This project is a Turborepo monorepo. Scaffold contains:

- `apps/web`: Next.js frontend
- `apps/server`: NestJS backend
- `packages/types`: shared contracts used by both apps
- `packages/typescript-config`: Baseline TypeScript config
- `packages/ui`: Shared UI primitives (shadcn)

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

Create a `.env` file in `apps/server` and in `apps/web`.

See [/apps/server/.env.example](./apps/server/.env.example) and [/apps/web/.env.example](./apps/web/.env.example).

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
pnpm exec turbo run e2e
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
pnpm --filter @ticket-booking/types dev
pnpm --filter @ticket-booking/types build
pnpm --filter @ticket-booking/types typecheck

# E2E package
pnpm --filter @ticket-booking/playwright-web e2e --only # Testing without running the application's build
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
