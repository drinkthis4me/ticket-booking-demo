# API

## Server APIs

### Users

| Method | Endpoint                        | Description                               |
| ------ | ------------------------------- | ----------------------------------------- |
| GET    | `/api/me`                       | Show signed-in user info                  |
| POST   | `/api/auth/sign-up`             | Register new user and sign in immediately |
| POST   | `/api/auth/sign-in`             | Sign in user                              |
| PATCH  | `/api/auth/password`            | Change password of the current user       |
| GET    | `/api/auth/sessions`            | List all sessions of the current user     |
| DELETE | `/api/auth/sessions/:id`        | Delete session by session ID              |
| POST   | `/api/auth/sign-out`            | Sign out user and delete current session  |
| DELETE | `/api/auth/sign-out-everywhere` | Sign out user and delete all session      |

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
