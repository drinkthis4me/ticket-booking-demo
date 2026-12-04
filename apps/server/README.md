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

## API (v1)

All endpoints should start with `/api/v1`.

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

**NOTE**: The probe is unversioned and served at the root, outside `/v1`.

### Auth

| Method | Endpoint                          | Description                               |
| ------ | --------------------------------- | ----------------------------------------- |
| GET    | `/me`                             | Show signed-in user info                  |
| POST   | `/auth/sign-up`                   | Register new user and sign in immediately |
| POST   | `/auth/email-verification/send`   | Send an account verification email        |
| POST   | `/auth/email-verification/verify` | Verify the account with token             |
| POST   | `/auth/password-reset/request`    | Send a password reset email               |
| POST   | `/auth/password-reset/confirm`    | Reset to new password with valid token    |
| POST   | `/auth/sign-in`                   | Sign in user                              |
| PATCH  | `/auth/password`                  | Change password of the current user       |
| GET    | `/auth/sessions`                  | List all sessions of the current user     |
| DELETE | `/auth/sessions/:id`              | Delete session by session ID              |
| POST   | `/auth/sign-out`                  | Sign out user and delete current session  |
| DELETE | `/auth/sign-out-everywhere`       | Sign out user and delete all session      |

### Events

| Method | Endpoint          | Query Params                                                                                                                                                                         | Description                                                                                                                     |
| ------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/catalog`        | -                                                                                                                                                                                    | Homepage curated content                                                                                                        |
| GET    | `/events`         | `?category=concerts&city=taipei&search=Swift&sort=upcoming,-price&starts_after=2026-07-01T00%3A00%3A00%2B08%3A00&starts_before=2026-08-01T00%3A00%3A00%2B08%3A00&page=1&pageSize=20` | Filter, multi-sort (title, price, upcoming, recently_announced; `-` = descending), and paginate events. Defaults to `upcoming`. |
| GET    | `/events/filters` | -                                                                                                                                                                                    | Dynamic filter options, currently cities with published events                                                                  |
| GET    | `/events/:id`     | -                                                                                                                                                                                    | Event details                                                                                                                   |

### TODO

| Method | Endpoint                   | Description           |
| ------ | -------------------------- | --------------------- |
| GET    | `/events/:id/availability` | Get seat availability |
| GET    | `/events/:id/seat-map`     | Get seat map          |
| POST   | `/events/:id/holds`        | Hold selected seats   |
| GET    | `/holds/:id`               | Get hold details      |
| DELETE | `/holds/:id`               | Release a hold        |
| POST   | `/holds/:id/purchase`      | Purchase held seats   |
| GET    | `/bookings/:id`            | Get booking details   |

## Password reset and email verification (development)

There is no mail server in this demo. The reset flow is:

1. `POST /auth/password-reset/request` with `{ "email": "..." }`. The answer is always `202`,
   whether or not an account exists.
2. In development the single-use link is printed to the server console. It points at
   `${APP_URL}/reset-password?token=...` and expires after 30 minutes.
3. `POST /auth/password-reset/confirm` with `{ "token": "...", "newPassword": "..." }`
   returns `204`. A successful reset ends every session of that user.

### Email verification

Sign-up sends a verification link automatically. A signed-up user can request another one through link with
`POST /auth/email-verification/send` (the address comes from the request body. Server only sends email if email exists and not verified).
In development the link is printed to the console, points at `${APP_URL}/verify-email?token=...` and
expires after 24 hours. `POST /auth/email-verification/verify` with `{ "token": "..." }` returns
`204` and marks the address verified; a link for an address that has since changed verifies nothing.

The app refuses to boot with `NODE_ENV=production` until a real delivery provider replaces the
console implementation — one-time tokens must never be written to a production log.

## Prisma

See [Prisma CLI](https://www.prisma.io/docs/cli/v7) for command usages.
