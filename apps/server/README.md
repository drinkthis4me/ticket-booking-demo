# Nestjs App

## Tech Stack

| name    | description         |
| ------- | ------------------- |
| NestJS  | Backend framework.  |
| prisma  | ORM for PostgreSQL. |
| ioredis | Redis client.       |
| vitest  | Testing library.    |

## Configuration

Environment variables are loaded from `.env` and validated at startup by the
configuration module in `src/core/config`. Copy `.env.example` to `.env` before
running the app; missing or invalid values stop the server from bootstrapping.

| Variable       | Required | Default       | Description                                    |
| -------------- | -------- | ------------- | ---------------------------------------------- |
| `NODE_ENV`     | No       | `development` | `development`, `test`, `production`            |
| `PORT`         | No       | `3001`        | HTTP server port                               |
| `DATABASE_URL` | Yes      | —             | PostgreSQL connection string                   |
| `REDIS_HOST`   | No       | `127.0.0.1`   | Redis host, used for sessions                  |
| `REDIS_PORT`   | No       | `6379`        | Redis port, used for sessions                  |
| `APP_URL`      | Yes      | —             | Web app origin: CORS, CSRF and sign-in trust   |
| `TRUST_PROXY`  | No       | `1`           | Trusted proxy hops; `0` when the API is direct |

Inject `AppConfigService` to read these values in application code. Sessions are stored in Redis, so the server
rejects sign-ins while Redis is unreachable rather than falling back to process memory.

## Prisma

See [Prisma CLI](https://www.prisma.io/docs/cli/v7) for command usages.

### Migration

Create a migration from changes in Prisma schema, apply it to the database, and trigger generators

```sh
pnpx prisma migrate dev --name migration_description
```
