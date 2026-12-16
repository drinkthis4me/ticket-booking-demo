# Seat Holding

## Architecture

- PostgreSQL + Prisma: durable inventory, hold records, and booking history.
- Redis: temporary seat locks with automatic expiration.
- NestJS: coordinates the hold workflow.
- Next.js: requests holds and displays their expiration.

## Responsibilities and source of truth

| State        | Authority                          | Meaning                                             |
| ------------ | ---------------------------------- | --------------------------------------------------- |
| Available    | PostgreSQL + Redis                 | EventSeat is AVAILABLE and has no active Redis lock |
| Held         | Redis                              | A temporary lock exists                             |
| Sold         | PostgreSQL                         | EventSeat is SOLD                                   |
| Not for sale | PostgreSQL inventory configuration | No sellable EventSeat exists for the physical seat  |

## Hold Lifecycle

```ts
enum HoldStatus {
  PENDING
  ACTIVE
  CONSUMED
  EXPIRED
  RELEASED
  FAILED
}

model Hold {
  id              String     @id @default(uuid()) @db.Uuid
  userId          String     @db.Uuid
  eventId         String     @db.Uuid
  requestKey      String     @db.VarChar(100)
  status          HoldStatus @default(PENDING)
  locksReleasedAt DateTime?  @db.Timestamptz(6)
  expiresAt       DateTime   @db.Timestamptz(6)
  createdAt       DateTime   @default(now()) @db.Timestamptz(6)
  updatedAt       DateTime   @updatedAt @db.Timestamptz(6)

  user    User       @relation(fields: [userId], references: [id])
  event   Event      @relation(fields: [eventId], references: [id])
  seats   HoldSeat[]
  booking Booking?

  @@unique([userId, requestKey])
  @@index([userId, status])
  @@index([status, expiresAt])
  @@index([eventId, status])
  @@index([status, createdAt])
}
```

```mermaid
flowchart TD
    A[PENDING] -->|All Redis lock acquired| B[ACTIVE]
    B -->|Checkout| C[CONSUMED]
    B -->|Release| D[RELEASED]
    B -->|TTL expires| E[EXPIRED]
    A -->|Lock acquisition failed| F[FAILED]
```

> [!NOTE]
> `HoldStatus` flag for `Hold` record:
>
> Hold operation involves two independent systems: PostgresSQL and Redis.
>
> Since there is no transaction that atomically commit both, we need `PENDING` state to represent operation that has started but hasn't successfully acquired its locks.

> [!NOTE]
> `locksReleasedAt` field:
>
> It tracks whether Redis clean up completed.
>
> When creating a hold, it starts as `null`.
>
> When the hold becomes ACTIVE, it is still null, because the locks are currently held.
>
> When the hold becomes `RELEASED`, `EXPIRED`, `FAILED`, or `CONSUMED`, cleanup becomes necessary. The worker or request handler releases the locks and sets the timestamp.

## Create hold API

### Endpoint:

```
POST /events/:eventId/holds
```

Authentication required. Get `userId` from the authenticated session.

### Body:

```ts
interface CreateHoldRequestDto {
  eventSeatId: string[];
  requestKey: string;
}

// Example
{
  "eventSeatIds": [
    "event-seat-uuid-1",
    "event-seat-uuid-2"
  ],
  "requestKey": "client-generated-unique-key"
}
```

### Success Response:

Both `POST /events/:eventId/holds` and `GET /holds/:holdId` return the same `HoldDetailDto`.

```ts
type HoldStatus = "PENDING" | "ACTIVE" | "CONSUMED" | "EXPIRED" | "RELEASED" | "FAILED";

interface HoldDetailDto {
  id: string;
  eventId: string;
  event: {
    slug: string;
    title: string;
    startsAt: string;
    doorsAt?: string;
    timeZone: string;
    venue: { name: string; city: string };
  };
  status: HoldStatus;
  expiresAt: string;
  serverNow: string;
  seats: {
    eventSeatId: string;
    sectionName: string;
    rowLabel: string;
    seatNumber: number;
    priceMinor: number;
  }[];
  totalMinor: number;
  currencyCode: string;
  bookingId?: string;
}

// Example
{
  "id": "hold-uuid",
  "eventId": "event-uuid",
  "event": {
    "slug": "mira-sol-night-bloom-tour",
    "title": "Mira Sol: Night Bloom Tour",
    "startsAt": "2027-03-14T01:00:00.000Z",
    "doorsAt": "2027-03-14T00:00:00.000Z",
    "timeZone": "America/New_York",
    "venue": { "name": "Meridian Theatre", "city": "Washington, DC" }
  },
  "status": "ACTIVE",
  "expiresAt": "2026-12-15T04:10:00.000Z",
  "serverNow": "2026-12-15T04:00:00.000Z",
  "seats": [
    {
      "eventSeatId": "event-seat-uuid-1",
      "sectionName": "Main Auditorium",
      "rowLabel": "C",
      "seatNumber": 4,
      "priceMinor": 6400
    },
    {
      "eventSeatId": "event-seat-uuid-2",
      "sectionName": "Main Auditorium",
      "rowLabel": "C",
      "seatNumber": 5,
      "priceMinor": 6400
    }
  ],
  "totalMinor": 12800,
  "currencyCode": "USD"
}
```

### Error Response

| HTTP | Code                     | Meaning                                      |
| ---- | ------------------------ | -------------------------------------------- |
| 400  | INVALID_HOLD_REQUEST     | Empty or malformed seat list                 |
| 404  | EVENT_NOT_FOUND          | Event doesn't exist or isn't public          |
| 409  | SALES_NOT_AVAILABLE      | Sales haven't started or have ended          |
| 409  | SEAT_NOT_AVAILABLE       | One or more seats cannot be held             |
| 409  | IDEMPOTENCY_KEY_REUSED   | Same key used with a different request       |
| 503  | HOLD_SERVICE_UNAVAILABLE | Redis or required infrastructure unavailable |

For a multi-seat request, use all-or-nothing semantics: either every requested seat is held, or none are.

## Hold Creation Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant API as NestJS
    participant DB as PostgreSQL
    participant R as Redis

    C->>API: POST /events/:id/holds
    API->>API: Validate request and user
    API->>DB: Find existing idempotency key
    DB-->>API: No existing hold
    API->>DB: Validate event and EventSeats
    DB-->>API: All seats AVAILABLE
    API->>DB: Create PENDING Hold + HoldSeats
    DB-->>API: Hold created
    API->>R: Atomic acquire all seat locks (Lua)
    R-->>API: Success / conflict

    alt All locks acquired
        API->>DB: PENDING → ACTIVE
        DB-->>API: Updated
        API-->>C: 201 Hold response
    else One or more locks unavailable
        API->>DB: PENDING → FAILED
        API-->>C: 409 SEAT_NOT_AVAILABLE
    end
```

### Step 1: Validate the request

Validate:

- Event ID format.
- Event exists and is published.
- Sales are currently open.
- eventSeatIds is not empty.
- No duplicate IDs.
- Maximum number of seats per hold (for example, 8).
- All requested seats belong to the specified event.

### Step 2: Handle idempotency

Look up `userId` + `requestKey` in the existing holds.

If an existing hold is found:

| Existing status      | Behavior                                     |
| -------------------- | -------------------------------------------- |
| ACTIVE and unexpired | Return the existing hold                     |
| PENDING              | Return an operation-in-progress response     |
| FAILED               | Return the recorded failure                  |
| RELEASED / EXPIRED   | Don't create another hold under the same key |
| CONSUMED             | Return the existing consumed hold            |

### Step 3: Validate inventory in PostgreSQL

Query `EventSeat` records for the request IDs.

Verify `eventId` match and `eventSeat.status` is `AVAILABLE`.

Also fetch the associated price tier and price.

### Step 4: Create the PENDING hold

Create the hold and its child records in one Prisma transaction.

### Step 5: Acquire all Redis locks atomically

One Redis key per event seat:

```
ticket:hold:{eventId}:eventSeatId

// Example
ticket:hold:{event-123}:seat-001 → hold-456
ticket:hold:{event-123}:seat-002 → hold-456
```

Use a Lua script that:

1. Checks whether any requested key already exists.
2. If any exists, returns failure without acquiring anything.
3. Otherwise, sets all keys with the same hold ID and TTL.
4. Returns success.

### Step 6: Activate the hold

If Redis acquisition succeeds, update `hold.status` to be `ACTIVE` and return the hold response.

If Redis acquisition fails because a seat is already held, mark the hold `FAILED` and return `409 SEAT_NOT_AVAILABLE`.

### Failure handling and consistency

| Failure point                               | Expected handling                                                                     |
| ------------------------------------------- | ------------------------------------------------------------------------------------- |
| PostgreSQL `PENDING` creation fails         | Don't acquire Redis locks                                                             |
| Redis unavailable                           | Mark `PENDING` hold `FAILED` if possible; return 503                                  |
| Redis reports a conflicting lock            | Mark hold `FAILED`; return 409                                                        |
| Redis succeeds, `ACTIVE` update fails       | Compare-and-delete Redis locks; leave/reconcile `PENDING` record                      |
| Application crashes after Redis acquisition | Redis TTL eventually releases locks; recovery process resolves stale `PENDING` record |
| Client times out after success              | Retry with same idempotency key and return existing hold                              |

#### Redis success; PostgresSQL fail

If Redis acquisition succeeds but the PostgreSQL update fails, release only keys owned by this hold by compare-and-delete.

```lua
-- KEYS = seat lock keys
-- ARGV[1] = expected holdId

local released = 0

for i = 1, #KEYS do
  if redis.call("GET", KEYS[i]) == ARGV[1] then
    redis.call("DEL", KEYS[i])
    released = released + 1
  end
end

return released
```

#### Stale `PENDING` records

Add a periodic worker to inspect the records.

```
Find `PENDING` holds older than a short safety window
    ↓
Check Redis keys
    ↓
All keys owned by this hold and not expired?
    ├── Yes → activate/reconcile the hold if still valid
    └── No  → mark FAILED and release any remaining owned keys
```

### Release flow

A user releases a hold when they decide they no longer want to proceed with purchasing the selected seats before the hold expires or checkout completes.

Typically the user is on the checkout page and clicks Cancel, Back to event, or Release seats.

#### Endpoint

```
DELETE /holds/:holdId
```

Only the hold owner can release it.

#### Response

| Current hold status    | DELETE behavior                           | HTTP |
| ---------------------- | ----------------------------------------- | ---- |
| ACTIVE                 | Release hold and its Redis locks          | 204  |
| RELEASED               | Already released; no-op                   | 204  |
| EXPIRED                | Cannot release; already expired           | 409  |
| CONSUMED               | Cannot release; booking consumed the hold | 409  |
| FAILED                 | Nothing was successfully held             | 409  |
| PENDING                | Operation still in progress               | 409  |
| Not found              | Hold doesn't exist                        | 404  |
| Not owned by user      | Don't disclose another user's hold        | 404  |
| Infrastructure failure | -                                         | 503  |

#### Flow

1. Load the hold and verify ownership.
2. If it is not `ACTIVE`, handle it idempotently according to its current status.
3. Compare-and-delete all Redis keys owned by this hold.
4. Mark the hold `RELEASED`.
5. Notify availability subscribers later, when SSE is implemented.

## Seat hold info API

Use scenario:

- User refreshes checkout page -> Recover hold details and expiration
- User returns after authentication redirect -> Check whether a hold was created
- Network timeout after creating hold -> Determine whether the request succeeded
- User opens checkout URL again -> Validate hold status
- Hold expires while user is on checkout -> Show the correct state
- User navigates back to checkout -> Restore the hold summary

### Endpoint:

```
GET /holds/:holdId
```

Require authentication and verify that the authenticated user owns the hold.

### Response

Returns the same `HoldDetailDto` as `POST /events/:eventId/holds`, produced by the same response mapper. `serverNow` anchors the checkout timer to the server clock. When a booking exists, the response also includes `bookingId` so a refresh of a consumed hold can redirect to confirmation.

Note that `ACTIVE` in PostgreSQL alone doesn't guarantee the Redis locks still exist. The service should verify the hold's effective validity, including expiration and lock ownership.

## Usage

Frontend should read `status` in the response and act accordingly:

- `PENDING`: Show a processing state and retry the request after a short delay.
- `ACTIVE`: Show countdown and continue checkout.
- `EXPIRED`: Show expiration message and return to seat map.
- `RELEASED`: Tell user the reservation was released and return to seat map.
- `CONSUMED`: Redirect to confirmation using `bookingId`.
- `FAILED`: Show an appropriate failure message.

# NestJs

Module design:

```
HoldsModule
│
├── HoldsController
│     ├── POST /events/:eventId/holds
│     ├── GET /holds/:holdId
│     └── DELETE /holds/:holdId
│
├── HoldsService
│     ├── createHold()
│     ├── releaseHold()
│     └── getHold()
│
├── SeatLockService
│     ├── acquireSeats()
│     ├── releaseSeats()
│     └── getSeatLocks()
│
└── HoldExpirationProcessor
      └── expireHolds()
```

# Next.js

Seat map viewing and seat selecting are allowed for guest.

Creating seat hold and checkout are for authenticated user only.

User navigation flow:

```mermaind
flowchart TD
    A[View seat map] --> B[Select seats]
    B --> C(Click continue)
    C -->|Guest| D[Sign-in/Sign-up]
    C -->|Authenticated| E[Create hold]
    D --> F[Seat hold successful]
    E --> F[Seat hold successful]
    F --> G[Checkout]
```

When guest tries to reserve seats, client should open a model with message "Sign in or create an account to reserve your selected seats".

## Persist selection

Keep the selection in a small client-side store with `sessionStorage`.

```ts
interface PendingSeatSelection {
  eventId: string;
  eventSeatIds: string[];
  createdAt: number;
}

const key = `pending-seat-selection:${eventId}`;

sessionStorage.setItem(
  key,
  JSON.stringify({
    eventId,
    eventSeatIds: [...selectedEventSeatIds],
    createdAt: Date.now(),
  }),
);
```

## Sign-in and redirect

Use the current event URL as the authentication callback destination.

```
/events/some-event-uuid
    ↓
/sign-in?callbackUrl=/events/some-event-uuid
    ↓
Authentication succeeds
    ↓
/events/some-event-uuid
    ↓
Restore selected seats
    ↓
Create hold
    ↓
Navigate to checkout only after successful hold creation
```

## Edge case: seats become unavailable during authentication process

Another user could snatch the seat before the current user sign in.

Client should proved an alert message that reads:

```
One or more selected seats are no longer available. Please review your selection.
```
