# API

## Server APIs

| Method | Endpoint                  | Purpose               |
| ------ | ------------------------- | --------------------- |
| GET    | `/api/events`             | List/search events    |
| GET    | `/api/events/:id`         | Event details         |
| GET    | `/api/events/:id/seats`   | Get seat availability |
| POST   | `/api/events/:id/holds`   | Hold selected seats   |
| GET    | `/api/holds/:id`          | Get hold details      |
| DELETE | `/api/holds/:id`          | Release a hold        |
| POST   | `/api/holds/:id/purchase` | Purchase held seats   |
| GET    | `/api/bookings/:id`       | Get booking details   |
