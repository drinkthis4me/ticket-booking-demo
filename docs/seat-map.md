# Seat map

## Overview

1. PostgreSQL — Physical layout and inventory
   - Venue, Section, Seat, EventSeat, and pricing.

2. NestJS — Seat map API
   - Combines venue layout, event-specific prices, inventory status, and temporary holds.

3. Next.js — Data fetching
   - Fetches the initial seat map and passes serializable data to the interactive client component.

4. React + D3 — Interactive visualization
   - Zoom, pan, hover, section highlighting, seat selection, and visual feedback.

## Database Schema

### Hierarchy

```
Venue
 ├── Section
 │    └── Seat
 ├── VenueMapElement
 │
 └── Event
      ├── EventPriceTier
      │
      └── EventSeat
           ├── Seat
           └── EventPriceTier
```

Seat describes a physical seat in a venue.

EventSeat describes that seat's inventory and price for one particular event.

### Schema

Illustrative excerpt. Not all fields are included.

```ts
model Venue {
  id        String   @id @default(uuid()) @db.Uuid
  slug      String   @unique @db.VarChar(150)
  name      String   @db.VarChar(255)
  createdAt DateTime @default(now()) @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @db.Timestamptz(6)

  // Coordinate space used by the venue's seat map
  mapWidth  Int?
  mapHeight Int?

  sections    Section[]
  events      Event[]
  mapElements VenueMapElement[]
}

// Venue landmarks in SVG for frontend to render
model VenueMapElement {
  id      String @id @default(uuid()) @db.Uuid
  venueId String @db.Uuid
  type    VenueMapElementType
  name    String? @db.VarChar(100)
  sortOrder Int @default(0)
  // SVG path in venue coordinate space.
  mapPath String? @db.Text
  // Optional rectangular geometry.
  x       Float?
  y       Float?
  width   Float?
  height  Float?
  createdAt DateTime @default(now()) @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @db.Timestamptz(6)

  venue Venue @relation(fields: [venueId], references: [id], onDelete: Cascade)

  @@index([venueId, sortOrder])
}

enum VenueMapElementType {
  STAGE
  PITCH
  COURT
  AISLE
  ENTRANCE
  OTHER
}

model Section {
  id        String @id @default(uuid()) @db.Uuid
  venueId   String @db.Uuid
  name      String @db.VarChar(100)
  sortOrder Int    @default(0)

  // Optional SVG path defining the section boundary
  mapPath   String? @db.Text

  // Position of the section label
  labelX    Float?
  labelY    Float?

  venue Venue  @relation(fields: [venueId], references: [id])
  seats Seat[]

  @@unique([venueId, name])
  @@index([venueId, sortOrder])
}

model Seat {
  id         String  @id @default(uuid()) @db.Uuid
  sectionId  String  @db.Uuid
  rowLabel   String  @db.VarChar(20)
  seatNumber Int
  seatType   SeatType @default(STANDARD)

  // Seat coordinate on seat map
  positionX  Float?
  positionY  Float?

  section    Section @relation(fields: [sectionId], references: [id])
  eventSeats EventSeat[]

  @@unique([sectionId, rowLabel, seatNumber])
  @@index([sectionId])
}

model EventSeat {
  id           String @id @default(uuid()) @db.Uuid
  eventId      String @db.Uuid
  seatId       String @db.Uuid
  priceTierId  String @db.Uuid

  status       EventSeatStatus @default(AVAILABLE)
  soldAt       DateTime? @db.Timestamptz(6)

  event        Event           @relation(fields: [eventId], references: [id])
  seat         Seat            @relation(fields: [seatId], references: [id])
  priceTier    EventPriceTier  @relation(fields: [priceTierId], references: [id])

  holdSeat     HoldSeat[]
  bookingSeat  BookingSeat?

  @@unique([eventId, seatId])
  @@index([eventId, status])
  @@index([priceTierId])
}

model EventPriceTier {
  id          String @id @default(uuid()) @db.Uuid
  eventId     String @db.Uuid
  name        String @db.VarChar(100)
  description String? @db.VarChar(255)

  priceMinor  Int
  sortOrder   Int   @default(0)

  eventSeats  EventSeat[]

  event       Event @relation(fields: [eventId], references: [id])

  @@unique([eventId, name])
  @@unique([eventId, id])
  @@index([eventId, sortOrder])
}

enum EventSeatStatus {
  AVAILABLE
  SOLD
}

enum VenueMapElementType {
  STAGE
  PITCH
  COURT
  AISLE
  ENTRANCE
  OTHER
}

// Venue landmarks in SVG for frontend to render (coordinate space matches Venue.mapWidth/mapHeight)
model VenueMapElement {
  id        String              @id @default(uuid()) @db.Uuid
  venueId   String              @db.Uuid
  type      VenueMapElementType
  name      String?             @db.VarChar(100)
  sortOrder Int                 @default(0)

  // SVG path in venue coordinate space.
  mapPath String? @db.Text

  // Optional rectangular geometry (axis-aligned only; no rotation).
  x      Float?
  y      Float?
  width  Float?
  height Float?

  createdAt DateTime @default(now()) @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @db.Timestamptz(6)

  venue Venue @relation(fields: [venueId], references: [id], onDelete: Cascade)

  @@index([venueId, sortOrder])
}
```

## API

```
[GET] /events/:id/seat-map
```

Returns the physical layout, event-specific seat prices, and current availability in one response.

### Response DTO

```ts
// No inventory record → not_for_sale;
// Sold in PostgreSQL → sold;
// Held in Redis → held;
// Otherwise → available;
type SeatAvailability = "available" | "held" | "sold" | "not_for_sale";

interface SeatMapDto {
  eventId: string;

  venue: {
    id: string;
    name: string;

    map: {
      width: number;
      height: number;
    };

    // Venue landmarks in the same coordinate space as venue.map
    mapElements: {
      id: string;
      type: "STAGE" | "PITCH" | "COURT" | "AISLE" | "ENTRANCE" | "OTHER";
      name?: string;
      sortOrder: number;
      mapPath?: string;
      rect?: { x: number; y: number; width: number; height: number };
    }[];
  };

  // For price legend.
  // `currencyCode` is copied from `Event.currencyCode`.
  priceTiers: {
    id: string;
    name: string;
    description?: string;
    priceMinor: number;
    currencyCode: string;
    sortOrder: number;
  }[];

  sections: {
    id: string;
    name: string;
    sortOrder: number;

    // Optional section boundary
    mapPath?: string;
    // Where to draw the section label
    labelPosition?: {
      x: number;
      y: number;
    };

    // Number of available seats in this section. Exclude held, sold, and not_for_sale.
    availableCount: number;

    seats: {
      id: string;
      rowLabel: string;
      seatNumber: number;

      x: number;
      y: number;
      seatType: "STANDARD" | "VIP" | "ACCESSIBLE";

      priceTierId?: string;
      availability: SeatAvailability;
    }[];
  }[];

  // When the seat map snapshot was generated
  asOf: string;
}
```

Example response:

```jsonc
{
  "eventId": "event-uuid",
  "venue": {
    "id": "venue-uuid",
    "name": "Taipei Arena",
    "map": {
      "width": 1000,
      "height": 700,
    },
    "mapElements": [
      {
        "id": "element-stage",
        "type": "STAGE",
        "name": "Main Stage",
        "sortOrder": 1,
        "rect": { "x": 400, "y": 40, "width": 200, "height": 60 },
      },
    ],
  },
  "priceTiers": [
    {
      "id": "tier-vip",
      "name": "VIP",
      "priceMinor": 580000,
      "currencyCode": "TWD",
      "sortOrder": 1,
    },
    {
      "id": "tier-standard",
      "name": "Standard",
      "priceMinor": 200000,
      "currencyCode": "TWD",
      "sortOrder": 2,
    },
  ],
  "sections": [
    {
      "id": "section-a",
      "name": "Section A",
      "sortOrder": 1,
      "availableCount": 2,
      "seats": [
        {
          "id": "seat-1",
          "rowLabel": "A",
          "seatNumber": 1,
          "x": 100,
          "y": 150,
          "seatType": "STANDARD",
          "availability": "available",
          "priceTierId": "tier-vip",
        },
        {
          "id": "seat-2",
          "rowLabel": "A",
          "seatNumber": 2,
          "x": 130,
          "y": 150,
          "seatType": "STANDARD",
          "availability": "held",
          "priceTierId": "tier-vip",
        },
      ],
    },
  ],
  // The response is a point-in-time snapshot (asOf), Redis/DB reads are not atomic,
  // and clients must handle stale availability by refreshing and treating hold/purchase
  // APIs as authoritative.
  "asOf": "2026-12-03T01:00:00.000Z",
}
```

Error response:

```json
{
  "type": "about:blank",
  "title": "Event not found",
  "status": 404,
  "detail": "Event does not exist or is not published.",
  "instance": "/api/v1/events/:id/seat-map",
  "code": "EVENT_NOT_FOUND",
  "timestamp": "2026-12-03T00:00:00.000Z",
  "traceId": "9c8baa33-8a9c-4e41-8953-14c15b39ef52"
}
```

The frontend should own the visual palette.

## NestJS

### Modules

| Module                  | Responsibility                                  |
| ----------------------- | ----------------------------------------------- |
| SeatMapModule           | Venue layout, event seats, prices, availability |
| SeatHoldsModule (later) | Create, release, and expire temporary holds     |
| BookingsModule (later)  | Purchase and booking confirmation               |

### Seat Map Service

#### Responsibilities:

1. Validate event: Find the event with status: PUBLISHED and its venue. Reject unpublished or nonexistent events.
2. Query PostgreSQL: Fetch venue dimensions, sections, seats, event inventory, and price tiers.
3. Batch-read Redis: Read hold keys for all relevant EventSeat IDs. Use pipelining or an equivalent batch operation rather than one network round trip per seat.
4. Combine availability: Determine each seat's availability using PostgreSQL and Redis.
5. Map and return DTO: Return a serializable response with the layout, pricing, and availability snapshot.

```ts
@Injectable()
export class SeatMapService {
  constructor(private readonly prisma: PrismaService) {}

  // GET /events/:id/seat-map
  async getSeatMap(id: string): Promise<SeatMapDto> {
    // Error handling:
    // - Invalid event ID -> 400 INVALID_EVENT_ID
    // - Event does not exist/ unpublished -> 404 EVENT_NOT_FOUND
    // - Cancelled -> 409 EVENT_CANCELLED
    // - Sales not started -> 409 SALES_NOT_STARTED
    // - Postponed -> 409	SALES_POSTPONED
    // - Sales ended -> 409	SALES_ENDED
    // - No map dimensions -> 500	SEAT_MAP_NOT_CONFIGURED
    // - No sections/seats ->	500	SEAT_MAP_NOT_CONFIGURED
    // - Database or Redis unavailable -> 503	SERVICE_UNAVAILABLE
    //
    // 1. Validate that the event has a usable seat map.
    // 2. Collect all EventSeat IDs.
    // 3. Batch-read their temporary holds from Redis.
    // 4. Map the results into SeatMapDto.
    //
    // Important: A seat with no corresponding EventSeat should still be included in the response,
    // but with no priceTierId, and it should not count toward availableCount.
    // (Only seats with price represent sellable seats.)
    //
  }
}
```

#### Availability resolution

The API combines two sources:

| PostgreSQL   | Redis       | API result   |
| ------------ | ----------- | ------------ |
| AVAILABLE    | No hold     | available    |
| AVAILABLE    | Active hold | held         |
| SOLD         | Any         | sold         |
| no EventSeat | Any         | not_for_sale |

PostgreSQL takes precedence over Redis. A sold seat must never appear available just because a Redis key is missing.

Redis holds expire automatically, so the API should treat expired keys as absent. The actual hold creation operation must still perform an atomic Redis acquisition; reading the seat map does not reserve anything.

### Redis

#### Key-value for holding seat

```
ticket:hold:{eventId}:{eventSeatId} {holdId}

<!--Example:-->
<!--Key:-->
ticket:hold:evt_123:es_456

<!--Value:-->
hold_789

<!--TTL:-->
600 seconds
```

#### Operations (Future. Not in this scope.)

| Operation    | Behavior                                      |
| ------------ | --------------------------------------------- |
| Create hold  | `SET key holdId NX EX 600`                    |
| Check hold   | `GET key`                                     |
| Release hold | Compare value with `holdId`, then delete      |
| Expiration   | Redis automatically removes the key after TTL |

#### Atomic multi-seat holds

If a user selects multiple seats, all seats must be held or none.

Use a Lua script to:

1. Check whether every requested key is available.
2. If any key is occupied, return failure without changing anything.
3. Otherwise, set every key to the same `holdId` with the TTL.

This prevents partial holds and race conditions.

Example:

```
ticket:hold:event-123:eventSeat-001 → hold-789
ticket:hold:event-123:eventSeat-002 → hold-789
ticket:hold:event-123:eventSeat-003 → hold-789
```

## Next.js

```

app/
└── events/
    └── [slugAndId]/
        └── seats/
            └── page.tsx // Server Component

features/
└── seat-selection/
├── seat-map.tsx // Client Component
├── seat-map-viewport.tsx
├── seat-map-section.tsx
├── seat-map-seat.tsx
├── seat-map-legend.tsx
└── seat-map-tooltip.tsx

```

```tsx
// page.tsx (Server Component)

export default async function SeatSelectionPage({ params }: PageProps) {
  const { slugAndId } = await params;
  const eventId = extractEventId(slugAndId);

  const seatMap = await getSeatMap(eventId);

  return <SeatMap data={seatMap} />;
}
```

```tsx
// seat-map.tsx

"use client";

interface SeatMapProps {
  data: SeatMapDto;
}

export function SeatMap({ data }: SeatMapProps) {
  // React owns:
  // - selected seats
  // - hover state
  // - selection summary
  // - API refresh state (manual refresh first. Replace with SSE later.)

  // D3 owns:
  // - zoom
  // - pan
  // - SVG viewport transform

  return <div>{/* SVG seat map and controls */}</div>;
}
```
