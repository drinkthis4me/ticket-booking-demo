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
| `REDIS_HOST`   | No       | `127.0.0.1`   | Redis host, used for sessions and reset tokens |
| `REDIS_PORT`   | No       | `6379`        | Redis port, used for sessions and reset tokens |
| `APP_URL`      | Yes      | —             | Web app origin: CORS, CSRF and sign-in trust   |
| `TRUST_PROXY`  | No       | `1`           | Trusted proxy hops; `0` when the API is direct |

Inject `AppConfigService` to read these values in application code. Sessions and one-time
password-reset / email-verification tokens are stored in Redis, so the server rejects auth requests
while Redis is unreachable rather than falling back to process memory.

## API

OpenAPI spec can be found on the Swagger server.

```
# Swagger UI
http://localhost:3001/api

# Swagger JSON
http://localhost:3001/api-json
```

### Health

| Method | Endpoint  | Description                                                  |
| ------ | --------- | ------------------------------------------------------------ |
| GET    | `/health` | Public liveness probe: `200 {"status":"ok"}` while API is up |

The probe is unversioned and served at the root, outside `/api/v1`.

### Users

| Method | Endpoint                              | Description                               |
| ------ | ------------------------------------- | ----------------------------------------- |
| GET    | `/api/me`                             | Show signed-in user info                  |
| POST   | `/api/auth/sign-up`                   | Register new user and sign in immediately |
| POST   | `/api/auth/email-verification/send`   | Send an account verification email        |
| POST   | `/api/auth/email-verification/verify` | Verify the account with token             |
| POST   | `/api/auth/password-reset/request`    | Send a password reset email               |
| POST   | `/api/auth/password-reset/confirm`    | Reset to new password with valid token    |
| POST   | `/api/auth/sign-in`                   | Sign in user                              |
| PATCH  | `/api/auth/password`                  | Change password of the current user       |
| GET    | `/api/auth/sessions`                  | List all sessions of the current user     |
| DELETE | `/api/auth/sessions/:id`              | Delete session by session ID              |
| POST   | `/api/auth/sign-out`                  | Sign out user and delete current session  |
| DELETE | `/api/auth/sign-out-everywhere`       | Sign out user and delete all session      |

### TODO

| Method | Endpoint                  | Description           |
| ------ | ------------------------- | --------------------- |
| GET    | `/api/events`             | List/search events    |
| GET    | `/api/events/:id`         | Event details         |
| GET    | `/api/events/:id/seats`   | Get seat availability |
| POST   | `/api/events/:id/holds`   | Hold selected seats   |
| GET    | `/api/holds/:id`          | Get hold details      |
| DELETE | `/api/holds/:id`          | Release a hold        |
| POST   | `/api/holds/:id/purchase` | Purchase held seats   |
| GET    | `/api/bookings/:id`       | Get booking details   |

## Password reset and email verification (development)

There is no mail server in this demo. The reset flow is:

1. `POST /api/auth/password-reset/request` with `{ "email": "..." }`. The answer is always `202`,
   whether or not an account exists.
2. In development the single-use link is printed to the server console. It points at
   `${APP_URL}/reset-password?token=...` and expires after 30 minutes.
3. `POST /api/auth/password-reset/confirm` with `{ "token": "...", "newPassword": "..." }`
   returns `204`. A successful reset ends every session of that user.

### Email verification

Sign-up sends a verification link automatically. A signed-in user can request another one with
`POST /api/auth/email-verification/send` (the address comes from the session, not the request body).
In development the link is printed to the console, points at `${APP_URL}/verify-email?token=...` and
expires after 24 hours. `POST /api/auth/email-verification/verify` with `{ "token": "..." }` returns
`204` and marks the address verified; a link for an address that has since changed verifies nothing.

The app refuses to boot with `NODE_ENV=production` until a real delivery provider replaces the
console implementation — one-time tokens must never be written to a production log.

## Prisma

See [Prisma CLI](https://www.prisma.io/docs/cli/v7) for command usages.

### Migration

Create a migration from changes in Prisma schema, apply it to the database, and trigger generators

```sh
pnpx prisma migrate dev --name migration_description
```
