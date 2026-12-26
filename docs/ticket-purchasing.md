# Ticket Purchasing

# Purchase Flow

No external payment integration. Keep it simple for demo purpose.

## 1. Checkout page

Call `POST /holds/:id/purchase`

## 2. Validate hold

- Authenticated owner
- Hold is ACTIVE
- Hold has not expired
- All expected Redis locks belong to this hold

## 3. PostgreSQL transaction

1. Conditionally consume the hold.
2. Mark all EventSeats as SOLD.
3. Create confirmed Booking.
4. Create BookingSeats with price snapshots.
5. Create one Ticket per BookingSeat.

## 4. After transaction commits

- Release Redis locks owned by the hold.
- Set locksReleasedAt.
- Return booking ID.

## 5. Booking confirmation page

Navigate to `/checkout/success/:bookingId` and display the booking info and tickets.

# Database

`Ticket` model: One admission credential for one purchased seat.

```ts
enum BookingStatus {
  CONFIRMED
  CANCELLED
}

model Booking {
  id             String        @id @default(uuid()) @db.Uuid
  userId         String        @db.Uuid
  holdId         String        @unique @db.Uuid
  status         BookingStatus @default(CONFIRMED)
  totalMinor     Int
  currencyCode   String        @db.VarChar(3)
  createdAt      DateTime      @default(now()) @db.Timestamptz(6)
  updatedAt      DateTime      @updatedAt @db.Timestamptz(6)

  user     User          @relation(fields: [userId], references: [id])
  hold     Hold          @relation(fields: [holdId], references: [id])
  seats    BookingSeat[]

  @@index([userId, createdAt])
  @@index([status, createdAt])
}

enum TicketStatus {
  ACTIVE
  USED
  VOID
}

model Ticket {
  id            String       @id @default(uuid()) @db.Uuid
  bookingSeatId String       @unique @db.Uuid
  status        TicketStatus @default(ACTIVE)
  issuedAt      DateTime     @default(now()) @db.Timestamptz(6)
  checkedInAt   DateTime?    @db.Timestamptz(6)

  bookingSeat BookingSeat @relation(
    fields: [bookingSeatId],
    references: [id],
    onDelete: Restrict
  )

  @@index([status])
}

model BookingSeat {
  id          String @id @default(uuid()) @db.Uuid
  bookingId   String @db.Uuid
  eventSeatId String @unique @db.Uuid
  priceMinor  Int

  // Other fields and relations...

  ticket Ticket?
}
```

# API

| Method | Endpoint              | Response                  | Description         |
| ------ | --------------------- | ------------------------- | ------------------- |
| POST   | `/holds/:id/purchase` | `201` PurchaseResponseDto | Purchase held seats |
| GET    | `/bookings`           | `200` BookingListDto      | List all bookings   |
| GET    | `/bookings/:id`       | `200` BookingDetailDto    | Get booking details |

## POST `/holds/:id/purchase`

### Request

Empty body. The hold already identifies the event, seats, prices, and owner.

### Response

```ts
interface PurchaseResponseDto {
  bookingId: string;
  status: "CONFIRMED";
}
```

### Errors

| Status | Scenario                                                              |
| ------ | --------------------------------------------------------------------- |
| 401    | Not authenticated                                                     |
| 404    | Hold not found or not owned                                           |
| 409    | Hold expired, released, or seats unavailable                          |
| 409    | Hold already consumed (unless returning its existing booking)         |
| 503    | Redis or database unavailable before purchase can be safely completed |

> [!NOTE]
> Idempotency: `Hold.id` should have a unique constraint on `Booking.holdId`.
> If the same purchase request is submitted again after success, return the existing booking instead of creating another one.

## GET `/bookings`

### Request

It should support pagination via query params.

```
GET /bookings?page=1&pageSize=10
```

### Response

```ts
interface BookingListDto {
  items: {
    id: string;
    status: "CONFIRMED" | "CANCELLED";
    event: {
      title: string;
      slug: string;
      startsAt: string;
      timeZone: string;
      venueName: string;
      city: string;
    };
    ticketCount: number;
    totalMinor: number;
    currencyCode: string;
    createdAt: string;
  }[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}
```

## GET `/bookings/:id`

### Response

It should return the booking, event, seats, and tickets.

```ts
interface BookingDetailDto {
  id: string;
  status: "CONFIRMED" | "CANCELLED";
  createdAt: string;

  event: {
    id: string;
    title: string;
    slug: string;
    startsAt: string;
    doorsAt?: string;
    timeZone: string;
    venue: {
      name: string;
      city: string;
      address: string;
    };
  };

  seats: {
    ticketId: string;
    sectionName: string;
    rowLabel: string;
    seatNumber: number;
    priceMinor: number;

    ticket: {
      status: "ACTIVE" | "USED" | "VOID";
      qrPayload: string;
      issuedAt: string;
      checkedInAt?: string;
    };
  }[];

  totalMinor: number;
  currencyCode: string;
}
```

# QR Code

One QR code per ticket, not one QR code per booking.

For example, a booking with three seats produces three tickets:

```
Booking #B001
├── Section A / Row 1 / Seat 1
│   └── Ticket T001 → QR code
├── Section A / Row 1 / Seat 2
│   └── Ticket T002 → QR code
└── Section A / Row 1 / Seat 3
    └── Ticket T003 → QR code
```

## QR code content

A deterministic HMAC-signed ticket token.

```
ticketId.signature
```

Where:

- `ticketId` identifies the ticket.
- `signature` is an HMAC-SHA256 signature generated using a server-side secret.
- The backend verifies the signature and then checks the ticket's database status.

> [!NOTE]
> The database remains authoritative: a valid signature does not mean the ticket is still valid. The ticket could have been voided or already used.

# Frontend Pages

| Page                         | Route Path                     | Main content                                          |
| ---------------------------- | ------------------------------ | ----------------------------------------------------- |
| Checkout                     | `/checkout/:holdId`            | Event summary, seats, total, Purchase button.         |
| Payment success              | `/checkout/success/:bookingId` | Purchase confirmation. Link to My tickets.            |
| My Tickets                   | `/tickets`                     | All bookings.                                         |
| My Tickets > Booking details | `/tickets/:bookingId`          | Booking information, individual tickets and QR codes. |

## Frontend Flow

1. User visits `/checkout/:holdId`.
2. Frontend fetches `GET /holds/:holdId`.
3. User clicks Purchase; frontend calls `POST /holds/:holdId/purchase`.
4. On success, response includes bookingId.
5. Navigate to `/checkout/success/:bookingId`.
6. Success page fetches `GET /bookings/:bookingId` and displays confirmation.

## Payment Success Page

The page content should include:

- Purchase successful message.
- Booking reference.
- Event name, date, and venue.
- Number of tickets and total paid.
- A link to view the tickets.
