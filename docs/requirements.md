# Project Requirements

## 1. Project Overviews

Build a simplified ticket-booking platform inspired by Ticketmaster. Users can browse events, view venue seating layouts, temporarily reserve seats, and purchase tickets.

This project is roughly based on system design problem ["Design Ticketmaster"](https://www.hellointerview.com/learn/system-design/problem-breakdowns/ticketmaster).

The primary goal is to practice system design concepts, particularly high-concurrency booking, inventory consistency, distributed locking, and traffic management.

### Tech Stack

- **Frontend:** Next.js, React, TypeScript
- **Backend:** NestJS, TypeScript
- **Database:** PostgreSQL, Prisma
- **Cache / Distributed Locking:** Redis
- **Background Jobs:** BullMQ
- **Real-time Communication:** SSE
- **Infrastructure:** Docker Compose
- **Testing:** Vitest, Playwright, k6

---

## 2. Functional Requirements

### Core Requirements

| ID    | Requirement                                                                       |
| ----- | --------------------------------------------------------------------------------- |
| FR-01 | Users can browse and search published events.                                     |
| FR-02 | Users can view event details, including venue, date, time, and ticket prices.     |
| FR-03 | Users can view the seating layout and availability for an event.                  |
| FR-04 | Users can select multiple available seats and temporarily hold them.              |
| FR-05 | A seat can only be held by one user at a time.                                    |
| FR-06 | Seat holds automatically expire after 10 minutes.                                 |
| FR-07 | Users can release their held seats before expiration.                             |
| FR-08 | Users can purchase tickets associated with an active hold.                        |
| FR-09 | The system prevents a seat from being sold more than once.                        |
| FR-10 | Users can view their booking history and booking details.                         |
| FR-11 | The system processes mock payments and handles successful or failed transactions. |
| FR-12 | Users receive a booking confirmation after successful payment.                    |

### Below-the-Line Requirements

| ID    | Requirement                                                             |
| ----- | ----------------------------------------------------------------------- |
| FR-13 | Admins can create, update, publish, and cancel events.                  |
| FR-14 | Admins can manage venues, sections, and seating layouts.                |
| FR-15 | Admins can configure ticket prices for individual events and seats.     |
| FR-16 | Users can cancel eligible bookings and receive simulated refunds.       |
| FR-17 | Users can retry failed payments where applicable.                       |
| FR-18 | Users can receive real-time seat availability updates.                  |
| FR-19 | The system supports a virtual waiting room for high-demand events.      |
| FR-20 | The system supports general admission tickets without assigned seating. |
| FR-21 | The system should provide QR code for ticket buyer as event admission.  |

---

## 3. Non-Functional Requirements

### Core Requirements

| ID     | Requirement                                                                                                      |
| ------ | ---------------------------------------------------------------------------------------------------------------- |
| NFR-01 | **Consistency:** A seat must never be sold to multiple users.                                                    |
| NFR-02 | **Concurrency:** Concurrent booking requests must be handled safely without overselling.                         |
| NFR-03 | **Atomicity:** A multi-seat hold must succeed or fail as a whole.                                                |
| NFR-04 | **Reliability:** Expired or abandoned holds must not permanently block inventory.                                |
| NFR-05 | **Idempotency:** Retried hold and purchase requests must not create duplicate operations.                        |
| NFR-06 | **Performance:** Event details and seat availability should respond within 500ms under normal load (p95 target). |
| NFR-07 | **Scalability:** The system should support horizontal scaling of stateless application instances.                |
| NFR-08 | **Security:** Users can only manage their own holds and bookings.                                                |
| NFR-09 | **Fault Tolerance:** Redis or application failures must not result in duplicate ticket sales.                    |
| NFR-10 | **Observability:** Important booking operations and failures must be logged and traceable.                       |

### Below-the-Line Requirements

| ID     | Requirement                                                                                              |
| ------ | -------------------------------------------------------------------------------------------------------- |
| NFR-11 | **Availability:** The system supports high availability across application and infrastructure instances. |
| NFR-12 | **Disaster Recovery:** Database backups and recovery procedures are available.                           |
| NFR-13 | **Traffic Management:** High-demand events are protected against sudden traffic spikes.                  |
| NFR-14 | **Rate Limiting:** Excessive requests from individual users or clients are restricted.                   |
| NFR-15 | **Real-time Performance:** Seat availability updates are delivered with minimal delay.                   |
| NFR-16 | **Payment Reliability:** Payment processing supports retries and duplicate callback protection.          |

---

## 4. System Constraints and Assumptions

### Core Constraints

- Each event is associated with one venue and one scheduled performance.
- The initial implementation supports assigned seating only.
- Each physical seat can only have one inventory record per event.
- A seat hold expires after 10 minutes.
- Redis manages temporary seat ownership and expiration.
- PostgreSQL is the source of truth for ticket inventory and completed bookings.
- PostgreSQL transactions and constraints protect against duplicate sales.
- Payment processing is simulated; no real payment gateway is required.
- All monetary values are stored as integer minor units.

### Below-the-Line Constraints

- Support multiple events hosted at the same venue.
- Support event-specific pricing.
- Support cancellation and refund workflows.
- Support future migration toward independently deployable services.

---

## 5. Out of Scope

The following features are excluded from the initial project:

- Real payment gateway integration.
- Mobile applications.
- Ticket resale marketplace.
- Dynamic pricing and promotional campaigns.
- Recommendation systems.
- Multiple currencies and international tax calculations.
- Complex fraud detection.
- Kubernetes-based deployment.
- Multi-region deployment.

---

## 6. Success Criteria

The project is considered successful when:

1. Users can browse events and select seats.
2. Users can temporarily hold multiple seats.
3. Holds automatically expire after 10 minutes.
4. Concurrent requests cannot hold the same seat simultaneously.
5. Users can purchase tickets using mock payments.
6. A seat can never be sold more than once.
7. Failed payment attempts do not result in sold tickets.
8. Retried purchase requests do not create duplicate bookings.
9. The system can demonstrate correct behavior under concurrent load testing.

### Key Engineering Demonstration

Simulate 100 concurrent users attempting to reserve the same seat.

**Expected result:**

- Exactly one user successfully acquires the seat.
- All other requests receive a conflict response.
- No duplicate holds or bookings are created.
- The seat remains correctly available or held according to the final system state.
