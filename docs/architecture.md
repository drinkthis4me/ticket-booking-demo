# Architecture

A modular monolith. Boring but bulletproof.

```
                Browser
                   |
                   v
             Next.js App
                   |
                REST API
                   |
                   v
             NestJS Backend
                   |
       +-----------+-----------+
       |           |           |
       v           v           v
  Event Module  Booking     User Module
                Module
                   |
           +-------+-------+
           |               |
           v               v
       PostgreSQL         Redis
```

## Modules

| Module       | Responsibility                            |
| ------------ | ----------------------------------------- |
| Auth         | Authentication and user sessions          |
| Events       | Event listing and event details           |
| Catalog      | Curated events for homepage               |
| Venues       | Venue and seat layout                     |
| Inventory    | Ticket availability                       |
| Seat-Map     | Seat availability in SVG                  |
| Seat-Holds   | Seat holds management                     |
| Bookings     | Booking and order lifecycle               |
| Payments     | Payment integration (simulated initially) |
| Waiting Room | Admission control for popular events      |

These logical modules can be extracted into independent microservices if needs arise.

## Infrastructure choices

| Component     | Initial choice        | Purpose                     |
| ------------- | --------------------- | --------------------------- |
| Database      | PostgreSQL            | Source of truth             |
| ORM           | Prisma                | Schema, migrations, queries |
| DTO           | Zod                   | Schema validation           |
| Cache / locks | Redis                 | Atomic seat holds           |
| Queue         | BullMQ                | Background jobs             |
| Real-time     | SSE                   | Live seat availability      |
| Search        | PostgreSQL indexes    | Event search                |
| Payments      | Mock payment provider | Simulate payment outcomes   |
| Load testing  | k6                    | Simulate concurrent buyers  |

- PostgreSQL + Prisma for ACID transaction.
- Redis for temporary seat holding. (`SET ticket:hold:{eventId}:{eventSeatId} {holdId} NX EX 600`)
- BullMQ for processing payment-related background tasks and cleaning up abandoned bookings.
