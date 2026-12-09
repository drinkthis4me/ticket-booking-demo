import { randomUUID } from "node:crypto";
import {
  EventPlacementType,
  EventSeatStatus,
  EventStatus,
  SeatType,
} from "../src/generated/prisma/enums";
import cuvilliesFloorplan from "./cuvillies-theater-floorplan.json";

const DAY_MS = 24 * 60 * 60 * 1000;

type PriceTiers = Record<SeatType, number>;

type SectionDefinition = {
  key: string;
  name: string;
  description: string;
  sortOrder: number;
  rows: number;
  seatsPerRow: number;
  seatType: SeatType;
  /** Natural keys such as "A1" that should be marked accessible. */
  accessibleSeats?: string[];
  /** Top-left origin of the section's seat grid in venue map coordinates. */
  originX: number;
  originY: number;
  /** Spacing between seat centers (and seat cell size) in map units. */
  seatGap?: number;
  paddingX?: number;
  paddingTop?: number;
  paddingBottom?: number;
  mapPath: string;
  labelX: number;
  labelY: number;
};

type VenueMapElementDefinition = {
  type: "STAGE" | "PITCH" | "COURT" | "AISLE" | "ENTRANCE" | "OTHER";
  name: string | null;
  sortOrder: number;
  mapPath?: string | null;
  x?: number | null;
  y?: number | null;
  width?: number | null;
  height?: number | null;
};

type VenueDefinition = {
  key: string;
  slug: string;
  name: string;
  address: string;
  city: string;
  region: string;
  postalCode: string;
  mapUrl: string;
  transitNote: string;
  accessibilityContact: string;
  capacity: number;
  mapWidth: number;
  mapHeight: number;
  mapElements: VenueMapElementDefinition[];
  sections: SectionDefinition[];
};

type PlacementDefinition = {
  type: EventPlacementType;
  sortOrder: number;
  startsInDays?: number;
  endsInDays?: number;
};

type EventDefinition = {
  slug: string;
  name: string;
  subtitle?: string;
  description: string;
  category: string;
  venue: string;
  startsInDays: number;
  durationHours: number;
  doorsMinutesBefore?: number;
  minimumAge?: number;
  statusNotice?: string;
  salesStartInDays?: number;
  salesEndInDays?: number;
  publishedDaysAgo?: number;
  status: EventStatus;
  currencyCode?: string;
  timeZone?: string;
  cover?: { photo: string; alt: string };
  priceTiers: PriceTiers;
  soldRatio?: number;
  soldOut?: boolean;
  placements?: PlacementDefinition[];
};

export type SeedPlan = {
  categories: Array<{ id: string; slug: string; name: string; sortOrder: number }>;
  venues: Array<{
    id: string;
    slug: string;
    name: string;
    address: string;
    city: string;
    region: string;
    postalCode: string;
    mapUrl: string;
    transitNote: string;
    accessibilityContact: string;
    capacity: number;
    mapWidth: number | null;
    mapHeight: number | null;
  }>;
  sections: Array<{
    id: string;
    venueId: string;
    name: string;
    description: string;
    sortOrder: number;
    mapPath: string | null;
    labelX: number | null;
    labelY: number | null;
  }>;
  seats: Array<{
    id: string;
    sectionId: string;
    rowLabel: string;
    seatNumber: number;
    seatType: SeatType;
    positionX: number;
    positionY: number;
  }>;
  events: Array<{
    id: string;
    slug: string;
    name: string;
    subtitle: string | null;
    description: string;
    currencyCode: string;
    status: EventStatus;
    coverImageUrl: string | null;
    coverImageAlt: string | null;
    timeZone: string;
    startsAt: Date;
    endsAt: Date;
    doorsAt: Date;
    minimumAge: number | null;
    statusNotice: string | null;
    salesStartsAt: Date | null;
    salesEndsAt: Date | null;
    publishedAt: Date | null;
    venueId: string;
    categoryId: string;
  }>;
  placements: Array<{
    id: string;
    type: EventPlacementType;
    sortOrder: number;
    startsAt: Date | null;
    endsAt: Date | null;
    eventId: string;
  }>;
  eventPriceTiers: Array<{
    id: string;
    eventId: string;
    name: string;
    description: string | null;
    priceMinor: number;
    sortOrder: number;
  }>;
  mapElements: Array<{
    id: string;
    venueId: string;
    type: "STAGE" | "PITCH" | "COURT" | "AISLE" | "ENTRANCE" | "OTHER";
    name: string | null;
    sortOrder: number;
    mapPath: string | null;
    x: number | null;
    y: number | null;
    width: number | null;
    height: number | null;
  }>;
  eventSeats: Array<{
    id: string;
    eventId: string;
    seatId: string;
    priceTierId: string;
    status: EventSeatStatus;
    soldAt: Date | null;
  }>;
};

type CuvilliesFloorplan = typeof cuvilliesFloorplan;

type CuvilliesSeatRuleContext = {
  sectionName: string;
  rowLabel: string;
  seatNumber: number;
};

const CUVILLIES_VENUE_KEY = "cuvillies";
const CUVILLIES_DEMO_EVENT_SLUG = "cuvillies-chamber-recital";

function getCuvilliesSeatType(seat: CuvilliesSeatRuleContext): SeatType {
  if (seat.sectionName === "Floor" && ["A", "B", "C", "D"].includes(seat.rowLabel)) {
    return SeatType.VIP;
  }
  if (
    seat.sectionName === "Floor" &&
    seat.rowLabel === "12" &&
    (seat.seatNumber === 163 || seat.seatNumber === 164)
  ) {
    return SeatType.ACCESSIBLE;
  }
  return SeatType.STANDARD;
}

function getCuvilliesPriceTierName(seat: CuvilliesSeatRuleContext, seatType: SeatType): string {
  if (seatType === SeatType.ACCESSIBLE) return "Accessible";
  if (seat.sectionName === "Floor" && ["A", "B", "C", "D"].includes(seat.rowLabel)) return "VIP";
  const boxRingSections = new Set([
    "Left Parterre Box",
    "Right Parterre Box",
    "Left Ring 1",
    "Left Ring 2",
    "Left Ring 3",
    "Right Ring 1",
    "Right Ring 2",
    "Right Ring 3",
  ]);
  if (boxRingSections.has(seat.sectionName) && ["5", "6", "7"].includes(seat.rowLabel)) {
    return "Premium Box/Ring (Rows 5-7)";
  }
  if (seat.sectionName === "Floor") return "Regular Floor";
  if (boxRingSections.has(seat.sectionName) && ["1", "2", "3", "4"].includes(seat.rowLabel)) {
    return "Box/Ring (Rows 1-4)";
  }
  if (seat.sectionName === "Middle Lodge") return "Middle Lodge";
  throw new Error(
    `Unhandled Cuvillies seat pricing rule for ${seat.sectionName} row ${seat.rowLabel}`,
  );
}

const CUVILLIES_TIER_ORDER = [
  { name: "VIP", priceMinor: 18000, sortOrder: 1 },
  { name: "Premium Box/Ring (Rows 5-7)", priceMinor: 14000, sortOrder: 2 },
  { name: "Regular Floor", priceMinor: 11000, sortOrder: 3 },
  { name: "Box/Ring (Rows 1-4)", priceMinor: 8000, sortOrder: 4 },
  { name: "Middle Lodge", priceMinor: 6000, sortOrder: 5 },
  { name: "Accessible", priceMinor: 4500, sortOrder: 6 },
] as const;

const CATEGORIES = [
  { slug: "concerts", name: "Concerts", sortOrder: 1 },
  { slug: "comedy", name: "Comedy", sortOrder: 2 },
  { slug: "theater", name: "Theater", sortOrder: 3 },
  { slug: "sports", name: "Sports", sortOrder: 4 },
  { slug: "festivals", name: "Festivals", sortOrder: 5 },
];

const VENUES: VenueDefinition[] = [
  {
    key: "atlas",
    slug: "rectangular-hall",
    name: "Kaohsiung Exhibition Center",
    address: "No. 29, Chenggong 2nd Rd",
    city: "Kaohsiung",
    region: "Kaohsiung City",
    postalCode: "806",
    mapUrl: "https://maps.example.com/rectangular-hall",
    transitNote: "Kaohsiung Exhibition Center light rail station",
    accessibilityContact: "access@rectangular.example",
    capacity: 320,
    mapWidth: 900,
    mapHeight: 760,
    mapElements: [
      { type: "STAGE", name: "Main Stage", sortOrder: 1, x: 300, y: 20, width: 300, height: 55 },
      { type: "AISLE", name: "Center Aisle", sortOrder: 2, x: 386, y: 110, width: 30, height: 594 },
      { type: "AISLE", name: "Cross Aisle", sortOrder: 3, x: 60, y: 392, width: 682, height: 30 },
    ],
    sections: [
      {
        key: "a1",
        name: "A1",
        description: "Front-left section.",
        sortOrder: 1,
        rows: 8,
        seatsPerRow: 10,
        seatType: SeatType.STANDARD,
        accessibleSeats: ["A1", "A2"],
        originX: 60,
        originY: 110,
        seatGap: 28,
        paddingX: 18,
        paddingTop: 34,
        paddingBottom: 14,
        mapPath: "M 60 110 H 376 V 382 H 60 Z",
        labelX: 218,
        labelY: 128,
      },
      {
        key: "a2",
        name: "A2",
        description: "Front-right section.",
        sortOrder: 2,
        rows: 8,
        seatsPerRow: 10,
        seatType: SeatType.STANDARD,
        accessibleSeats: ["A1", "A2"],
        originX: 426,
        originY: 110,
        seatGap: 28,
        paddingX: 18,
        paddingTop: 34,
        paddingBottom: 14,
        mapPath: "M 426 110 H 742 V 382 H 426 Z",
        labelX: 584,
        labelY: 128,
      },
      {
        key: "b1",
        name: "B1",
        description: "Back-left section.",
        sortOrder: 3,
        rows: 8,
        seatsPerRow: 10,
        seatType: SeatType.STANDARD,
        originX: 60,
        originY: 432,
        seatGap: 28,
        paddingX: 18,
        paddingTop: 34,
        paddingBottom: 14,
        mapPath: "M 60 432 H 376 V 704 H 60 Z",
        labelX: 218,
        labelY: 450,
      },
      {
        key: "b2",
        name: "B2",
        description: "Back-right section.",
        sortOrder: 4,
        rows: 8,
        seatsPerRow: 10,
        seatType: SeatType.STANDARD,
        originX: 426,
        originY: 432,
        seatGap: 28,
        paddingX: 18,
        paddingTop: 34,
        paddingBottom: 14,
        mapPath: "M 426 432 H 742 V 704 H 426 Z",
        labelX: 584,
        labelY: 450,
      },
    ],
  },
  {
    key: "riverbend",
    slug: "grand-theater",
    name: "Grand Theater",
    address: "12 Dihua Street, Datong District",
    city: "Taipei",
    region: "Taipei City",
    postalCode: "103",
    mapUrl: "https://maps.example.com/grand-theater",
    transitNote: "Metro Minquan W. Rd Station, exit 2.",
    accessibilityContact: "access@grandtheater.example",
    capacity: 1032,
    mapWidth: 1200,
    mapHeight: 900,
    mapElements: [
      { type: "STAGE", name: "Main Stage", sortOrder: 1, x: 450, y: 20, width: 300, height: 60 },
    ],
    sections: [
      // A tier (front, VIP) - 6 rows x 8 seats = 48 each
      {
        key: "a1",
        name: "A1",
        description: "Front-left premium section.",
        sortOrder: 1,
        rows: 6,
        seatsPerRow: 8,
        seatType: SeatType.VIP,
        originX: 190,
        originY: 120,
        seatGap: 28,
        paddingX: 18,
        paddingTop: 34,
        paddingBottom: 14,
        mapPath: "M 190 120 H 450 V 336 H 190 Z",
        labelX: 320,
        labelY: 138,
      },
      {
        key: "a2",
        name: "A2",
        description: "Front-center premium section.",
        sortOrder: 2,
        rows: 6,
        seatsPerRow: 8,
        seatType: SeatType.VIP,
        originX: 470,
        originY: 120,
        seatGap: 28,
        paddingX: 18,
        paddingTop: 34,
        paddingBottom: 14,
        mapPath: "M 470 120 H 730 V 336 H 470 Z",
        labelX: 600,
        labelY: 138,
      },
      {
        key: "a3",
        name: "A3",
        description: "Front-right premium section.",
        sortOrder: 3,
        rows: 6,
        seatsPerRow: 8,
        seatType: SeatType.VIP,
        originX: 750,
        originY: 120,
        seatGap: 28,
        paddingX: 18,
        paddingTop: 34,
        paddingBottom: 14,
        mapPath: "M 750 120 H 1010 V 336 H 750 Z",
        labelX: 880,
        labelY: 138,
      },
      // B tier (middle) - 8 rows x 12 seats = 96 each
      {
        key: "b1",
        name: "B1",
        description: "Middle-left section.",
        sortOrder: 4,
        rows: 8,
        seatsPerRow: 12,
        seatType: SeatType.STANDARD,
        originX: 100,
        originY: 360,
        seatGap: 24,
        paddingX: 16,
        paddingTop: 32,
        paddingBottom: 14,
        mapPath: "M 100 360 H 420 V 598 H 100 Z",
        labelX: 260,
        labelY: 378,
      },
      {
        key: "b2",
        name: "B2",
        description: "Middle-center section.",
        sortOrder: 5,
        rows: 8,
        seatsPerRow: 12,
        seatType: SeatType.STANDARD,
        accessibleSeats: ["A1", "A2"],
        originX: 440,
        originY: 360,
        seatGap: 24,
        paddingX: 16,
        paddingTop: 32,
        paddingBottom: 14,
        mapPath: "M 440 360 H 760 V 598 H 440 Z",
        labelX: 600,
        labelY: 378,
      },
      {
        key: "b3",
        name: "B3",
        description: "Middle-right section.",
        sortOrder: 6,
        rows: 8,
        seatsPerRow: 12,
        seatType: SeatType.STANDARD,
        originX: 780,
        originY: 360,
        seatGap: 24,
        paddingX: 16,
        paddingTop: 32,
        paddingBottom: 14,
        mapPath: "M 780 360 H 1100 V 598 H 780 Z",
        labelX: 940,
        labelY: 378,
      },
      // C tier (back) - 10 rows x 12 seats = 120 each
      {
        key: "c1",
        name: "C1",
        description: "Back far-left section.",
        sortOrder: 7,
        rows: 10,
        seatsPerRow: 12,
        seatType: SeatType.STANDARD,
        originX: 50,
        originY: 630,
        seatGap: 16,
        paddingX: 10,
        paddingTop: 26,
        paddingBottom: 10,
        mapPath: "M 50 630 H 262 V 826 H 50 Z",
        labelX: 156,
        labelY: 646,
      },
      {
        key: "c2",
        name: "C2",
        description: "Back left-center section.",
        sortOrder: 8,
        rows: 10,
        seatsPerRow: 12,
        seatType: SeatType.STANDARD,
        originX: 272,
        originY: 630,
        seatGap: 16,
        paddingX: 10,
        paddingTop: 26,
        paddingBottom: 10,
        mapPath: "M 272 630 H 484 V 826 H 272 Z",
        labelX: 378,
        labelY: 646,
      },
      {
        key: "c3",
        name: "C3",
        description: "Back center section.",
        sortOrder: 9,
        rows: 10,
        seatsPerRow: 12,
        seatType: SeatType.STANDARD,
        originX: 494,
        originY: 630,
        seatGap: 16,
        paddingX: 10,
        paddingTop: 26,
        paddingBottom: 10,
        mapPath: "M 494 630 H 706 V 826 H 494 Z",
        labelX: 600,
        labelY: 646,
      },
      {
        key: "c4",
        name: "C4",
        description: "Back right-center section.",
        sortOrder: 10,
        rows: 10,
        seatsPerRow: 12,
        seatType: SeatType.STANDARD,
        originX: 716,
        originY: 630,
        seatGap: 16,
        paddingX: 10,
        paddingTop: 26,
        paddingBottom: 10,
        mapPath: "M 716 630 H 928 V 826 H 716 Z",
        labelX: 822,
        labelY: 646,
      },
      {
        key: "c5",
        name: "C5",
        description: "Back far-right section.",
        sortOrder: 11,
        rows: 10,
        seatsPerRow: 12,
        seatType: SeatType.STANDARD,
        originX: 938,
        originY: 630,
        seatGap: 16,
        paddingX: 10,
        paddingTop: 26,
        paddingBottom: 10,
        mapPath: "M 938 630 H 1150 V 826 H 938 Z",
        labelX: 1044,
        labelY: 646,
      },
    ],
  },
  {
    key: "aurora",
    slug: "national-stadium",
    name: "National Stadium",
    address: "88 Songzhi Road, Xinyi District",
    city: "Taipei",
    region: "Taipei City",
    postalCode: "110",
    mapUrl: "https://maps.example.com/national-stadium",
    transitNote: "Metro Taipei 101 Station, exit 4.",
    accessibilityContact: "access@nationalstadium.example",
    capacity: 7000,
    mapWidth: 1800,
    mapHeight: 1200,
    mapElements: [
      { type: "PITCH", name: "Pitch", sortOrder: 1, x: 550, y: 350, width: 700, height: 500 },
    ],
    sections: [
      {
        key: "north",
        name: "North Stand",
        description: "North end stand behind the goal.",
        sortOrder: 1,
        rows: 25,
        seatsPerRow: 60,
        seatType: SeatType.STANDARD,
        accessibleSeats: ["A1", "A2", "A3", "A4"],
        originX: 660,
        originY: 90,
        seatGap: 8,
        paddingX: 10,
        paddingTop: 26,
        paddingBottom: 10,
        mapPath: "M 660 90 H 1160 V 326 H 660 Z",
        labelX: 910,
        labelY: 104,
      },
      {
        key: "west",
        name: "West Stand",
        description: "West sideline stand.",
        sortOrder: 2,
        rows: 25,
        seatsPerRow: 80,
        seatType: SeatType.STANDARD,
        accessibleSeats: ["A1", "A2", "A3", "A4"],
        originX: 40,
        originY: 482,
        seatGap: 6,
        paddingX: 10,
        paddingTop: 26,
        paddingBottom: 10,
        mapPath: "M 40 482 H 540 V 668 H 40 Z",
        labelX: 290,
        labelY: 496,
      },
      {
        key: "east",
        name: "East Stand",
        description: "East sideline stand.",
        sortOrder: 3,
        rows: 25,
        seatsPerRow: 80,
        seatType: SeatType.STANDARD,
        accessibleSeats: ["A1", "A2", "A3", "A4"],
        originX: 1260,
        originY: 482,
        seatGap: 6,
        paddingX: 10,
        paddingTop: 26,
        paddingBottom: 10,
        mapPath: "M 1260 482 H 1760 V 668 H 1260 Z",
        labelX: 1510,
        labelY: 496,
      },
      {
        key: "south",
        name: "South Stand",
        description: "South end stand behind the goal.",
        sortOrder: 4,
        rows: 25,
        seatsPerRow: 60,
        seatType: SeatType.STANDARD,
        accessibleSeats: ["A1", "A2", "A3", "A4"],
        originX: 660,
        originY: 890,
        seatGap: 8,
        paddingX: 10,
        paddingTop: 26,
        paddingBottom: 10,
        mapPath: "M 660 890 H 1160 V 1126 H 660 Z",
        labelX: 910,
        labelY: 904,
      },
    ],
  },
];

const unsplash = (photo: string) =>
  `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=1600&q=80`;

/** Curated events above stay fixed; the rest are generated for a realistic list. */
const GENERATED_EVENT_COUNT = 86;
const GENERATED_CURRENCIES = ["TWD", "USD", "JPY", "HKD", "SGD", "EUR"];
const GENERATED_TIME_ZONES = [
  "Asia/Taipei",
  "Asia/Tokyo",
  "Asia/Hong_Kong",
  "Asia/Singapore",
  "America/Los_Angeles",
  "Europe/London",
];
const GENERATED_PHOTOS = [
  "photo-1493225457124-a3eb161ffa5f",
  "photo-1470225620780-dba8ba36b745",
  "photo-1516450360452-9312f5e86fc7",
];
const GENERATED_THEMES = [
  { word: "Amber", subject: "Orchestra", category: "concerts", venue: "aurora" },
  { word: "Blue", subject: "Comedy Hour", category: "comedy", venue: "atlas" },
  { word: "Cobalt", subject: "Playhouse", category: "theater", venue: "riverbend" },
  { word: "Crimson", subject: "Track Meet", category: "sports", venue: "aurora" },
  { word: "Golden", subject: "Arts Festival", category: "festivals", venue: "aurora" },
  { word: "Silver", subject: "Jazz Session", category: "concerts", venue: "riverbend" },
  { word: "Velvet", subject: "Sketch Night", category: "comedy", venue: "atlas" },
  { word: "Ivory", subject: "Stage Play", category: "theater", venue: "riverbend" },
  { word: "Neon", subject: "City Games", category: "sports", venue: "aurora" },
  { word: "Copper", subject: "Light Festival", category: "festivals", venue: "riverbend" },
] as const;

const GENERATED_PRICE_TIERS: Record<(typeof GENERATED_THEMES)[number]["category"], PriceTiers> = {
  concerts: {
    [SeatType.STANDARD]: 1800,
    [SeatType.VIP]: 3200,
    [SeatType.ACCESSIBLE]: 1200,
  },
  comedy: {
    [SeatType.STANDARD]: 1000,
    [SeatType.VIP]: 1600,
    [SeatType.ACCESSIBLE]: 800,
  },
  theater: {
    [SeatType.STANDARD]: 1500,
    [SeatType.VIP]: 2400,
    [SeatType.ACCESSIBLE]: 1000,
  },
  sports: {
    [SeatType.STANDARD]: 1200,
    [SeatType.VIP]: 2800,
    [SeatType.ACCESSIBLE]: 900,
  },
  festivals: {
    [SeatType.STANDARD]: 1400,
    [SeatType.VIP]: 2600,
    [SeatType.ACCESSIBLE]: 1000,
  },
};

function generatedStatus(index: number): EventStatus {
  if (index % 13 === 0) {
    return EventStatus.CANCELLED;
  }
  if (index % 17 === 0) {
    return EventStatus.POSTPONED;
  }
  if (index % 9 === 0) {
    return EventStatus.DRAFT;
  }
  return EventStatus.PUBLISHED;
}

function buildGeneratedEvents(): EventDefinition[] {
  return Array.from({ length: GENERATED_EVENT_COUNT }, (_, index) => {
    const theme = GENERATED_THEMES[index % GENERATED_THEMES.length]!;
    const sequence = String(index + 1).padStart(2, "0");
    const name = `${theme.word} ${theme.subject} ${sequence}`;
    const status = generatedStatus(index);
    const startsInDays = 150 + index * 2;
    const soldOut = index % 17 === 0;

    return {
      slug: `${name.toLowerCase().replace(/\s+/g, "-")}`,
      name,
      description: `A rotating ${theme.category} program with a changing lineup, presented as session ${sequence}.`,
      category: theme.category,
      venue: theme.venue,
      startsInDays,
      durationHours: 1.5 + (index % 5) * 0.5,
      doorsMinutesBefore: 60,
      minimumAge: index % 4 === 0 ? 18 : undefined,
      statusNotice:
        status === EventStatus.CANCELLED
          ? "This event was cancelled. All ticket purchases are refunded in full to the original payment method."
          : status === EventStatus.POSTPONED
            ? "This event was postponed. A new date will be announced; all tickets remain valid or can be refunded."
            : undefined,
      salesStartInDays: -4 - (index % 8),
      salesEndInDays: startsInDays - 1,
      // Keep the curated announcements as the three most recently published events.
      publishedDaysAgo: status === EventStatus.DRAFT ? undefined : 4 + (index % 40),
      status,
      currencyCode: GENERATED_CURRENCIES[index % GENERATED_CURRENCIES.length],
      timeZone: GENERATED_TIME_ZONES[index % GENERATED_TIME_ZONES.length],
      priceTiers: GENERATED_PRICE_TIERS[theme.category],
      soldOut,
      soldRatio: soldOut ? undefined : (index % 10) / 10,
      cover:
        index % 5 === 0
          ? { photo: GENERATED_PHOTOS[index % GENERATED_PHOTOS.length]!, alt: `${name} artwork.` }
          : undefined,
    };
  });
}

/**
 * Dates are relative to seed time so the catalog always has an active featured
 * slot, six curated home events, and three fresh announcements.
 */
const EVENTS: EventDefinition[] = [
  {
    slug: "mira-sol-night-bloom-tour",
    name: "Mira Sol: Night Bloom Tour",
    subtitle: "Taipei opening night",
    description:
      "The Night Bloom tour opens with a full-band set, immersive lighting, and a short acoustic encore.",
    category: "concerts",
    venue: "aurora",
    startsInDays: 45,
    durationHours: 3,
    doorsMinutesBefore: 60,
    salesStartInDays: -21,
    salesEndInDays: 44,
    publishedDaysAgo: 18,
    status: EventStatus.PUBLISHED,
    cover: {
      photo: "photo-1768369109924-6adf39593bd0",
      alt: "Mira Sol performing under blue stage light.",
    },
    priceTiers: {
      [SeatType.STANDARD]: 2800,
      [SeatType.VIP]: 5800,
      [SeatType.ACCESSIBLE]: 1800,
    },
    soldRatio: 0.18,
    placements: [{ type: EventPlacementType.HOME_FEATURED, sortOrder: 1 }],
  },
  {
    slug: "indigo-hours",
    name: "Indigo Hours",
    subtitle: "Live at Riverbend",
    description: "An evening of slow-burning indie songs from the quartet's new record.",
    category: "concerts",
    venue: "riverbend",
    startsInDays: 52,
    durationHours: 2.5,
    doorsMinutesBefore: 45,
    minimumAge: 18,
    salesStartInDays: -14,
    salesEndInDays: 51,
    publishedDaysAgo: 12,
    status: EventStatus.PUBLISHED,
    cover: {
      photo: "photo-1501386761578-eac5c94b800a",
      alt: "Indigo Hours playing to a packed ballroom.",
    },
    priceTiers: {
      [SeatType.STANDARD]: 2400,
      [SeatType.VIP]: 4200,
      [SeatType.ACCESSIBLE]: 1600,
    },
    soldRatio: 0.62,
    placements: [{ type: EventPlacementType.HOME_EVENTS, sortOrder: 1 }],
  },
  {
    slug: "the-lantern-room-winter-program",
    name: "The Lantern Room: Winter Program",
    description: "Two new one-act plays staged in the round under warm lantern light.",
    category: "theater",
    venue: "riverbend",
    startsInDays: 58,
    durationHours: 2,
    salesStartInDays: -10,
    salesEndInDays: 57,
    publishedDaysAgo: 9,
    status: EventStatus.PUBLISHED,
    cover: {
      photo: "photo-1503095396549-807759245b35",
      alt: "A dark theater stage lit by a single warm spot.",
    },
    priceTiers: {
      [SeatType.STANDARD]: 2200,
      [SeatType.VIP]: 3600,
      [SeatType.ACCESSIBLE]: 1500,
    },
    soldRatio: 0.25,
    placements: [{ type: EventPlacementType.HOME_EVENTS, sortOrder: 2 }],
  },
  {
    slug: "northbound-comedy-night",
    name: "Northbound Comedy Night",
    description: "Four stand-up comics, one stage, no intermission.",
    category: "comedy",
    venue: "atlas",
    startsInDays: 64,
    durationHours: 2,
    salesStartInDays: 7,
    salesEndInDays: 63,
    publishedDaysAgo: 5,
    status: EventStatus.PUBLISHED,
    cover: {
      photo: "photo-1516280440614-37939bbacd81",
      alt: "A microphone waiting on a small comedy club stage.",
    },
    priceTiers: {
      [SeatType.STANDARD]: 1200,
      [SeatType.VIP]: 1800,
      [SeatType.ACCESSIBLE]: 900,
    },
    placements: [{ type: EventPlacementType.HOME_EVENTS, sortOrder: 3 }],
  },
  {
    slug: "capital-derby",
    name: "Capital Derby",
    description: "The season's headline race night, with seating across all three tiers.",
    category: "sports",
    venue: "aurora",
    startsInDays: 72,
    durationHours: 3,
    salesStartInDays: -5,
    salesEndInDays: 71,
    publishedDaysAgo: 6,
    status: EventStatus.PUBLISHED,
    priceTiers: {
      [SeatType.STANDARD]: 1800,
      [SeatType.VIP]: 4800,
      [SeatType.ACCESSIBLE]: 1200,
    },
    soldOut: true,
    placements: [{ type: EventPlacementType.HOME_EVENTS, sortOrder: 4 }],
  },
  {
    slug: "sable-arcade",
    name: "Sable Arcade",
    description: "Synth-driven melodies and a wall of stage lights from the duo's live show.",
    category: "concerts",
    venue: "aurora",
    startsInDays: 80,
    durationHours: 2.5,
    salesStartInDays: 2,
    salesEndInDays: 79,
    publishedDaysAgo: 4,
    status: EventStatus.PUBLISHED,
    cover: {
      photo: "photo-1516450360452-9312f5e86fc7",
      alt: "Sable Arcade silhouetted against a wall of stage lights.",
    },
    priceTiers: {
      [SeatType.STANDARD]: 2600,
      [SeatType.VIP]: 4600,
      [SeatType.ACCESSIBLE]: 1700,
    },
    placements: [{ type: EventPlacementType.HOME_EVENTS, sortOrder: 5 }],
  },
  {
    slug: "lantern-festival-nights",
    name: "Lantern Festival Nights",
    description: "Four evenings of lantern displays, street food, and live acoustic sets.",
    category: "festivals",
    venue: "riverbend",
    startsInDays: 90,
    durationHours: 4,
    salesStartInDays: -1,
    salesEndInDays: 89,
    publishedDaysAgo: 8,
    status: EventStatus.PUBLISHED,
    cover: {
      photo: "photo-1514525253161-7a46d19cd819",
      alt: "A crowd gathered under warm festival lights.",
    },
    priceTiers: {
      [SeatType.STANDARD]: 1600,
      [SeatType.VIP]: 2800,
      [SeatType.ACCESSIBLE]: 1100,
    },
    soldRatio: 0.4,
    placements: [{ type: EventPlacementType.HOME_EVENTS, sortOrder: 6 }],
  },
  {
    slug: "meridian-symphony-rachmaninoff",
    name: "Meridian Symphony: Rachmaninoff",
    subtitle: "Second Symphony",
    description: "A full orchestral program in the theatre's warmest acoustic setting.",
    category: "concerts",
    venue: "riverbend",
    startsInDays: 100,
    durationHours: 2.5,
    salesStartInDays: 12,
    salesEndInDays: 99,
    publishedDaysAgo: 1,
    status: EventStatus.PUBLISHED,
    cover: {
      photo: "photo-1465847899084-d164df4dedc6",
      alt: "A full orchestra tuning under warm hall lighting.",
    },
    priceTiers: {
      [SeatType.STANDARD]: 2000,
      [SeatType.VIP]: 3400,
      [SeatType.ACCESSIBLE]: 1400,
    },
  },
  {
    slug: "paper-lanterns-a-new-play",
    name: "Paper Lanterns",
    subtitle: "A new play in two acts",
    description:
      "A family drama about letters that never arrived and the lanterns that carried them.",
    category: "theater",
    venue: "riverbend",
    startsInDays: 108,
    durationHours: 2,
    salesStartInDays: -2,
    salesEndInDays: 107,
    publishedDaysAgo: 2,
    status: EventStatus.PUBLISHED,
    cover: {
      photo: "photo-1470225620780-dba8ba36b745",
      alt: "A single spotlight on an empty stage before the performance.",
    },
    priceTiers: {
      [SeatType.STANDARD]: 1900,
      [SeatType.VIP]: 3000,
      [SeatType.ACCESSIBLE]: 1300,
    },
    soldRatio: 0.1,
  },
  {
    slug: "riverside-comedy-marathon",
    name: "Riverside Comedy Marathon",
    description: "Three hours of sketches, impressions, and a closing open-mic session.",
    category: "comedy",
    venue: "atlas",
    startsInDays: 115,
    durationHours: 3,
    salesStartInDays: 5,
    salesEndInDays: 114,
    publishedDaysAgo: 3,
    status: EventStatus.PUBLISHED,
    cover: {
      photo: "photo-1475721027785-f74eccf877e2",
      alt: "A small stage set with two stools and a microphone.",
    },
    priceTiers: {
      [SeatType.STANDARD]: 1100,
      [SeatType.VIP]: 1700,
      [SeatType.ACCESSIBLE]: 800,
    },
  },
  {
    slug: "taipei-marathon-expo",
    name: "Taipei Marathon Expo",
    description: "Race-pack pickup, gear talks, and a preview of the course for runners.",
    category: "sports",
    venue: "aurora",
    startsInDays: 122,
    durationHours: 5,
    salesStartInDays: -8,
    salesEndInDays: 121,
    publishedDaysAgo: 20,
    status: EventStatus.PUBLISHED,
    cover: {
      photo: "photo-1552674605-db6ffd4facb5",
      alt: "Runners on a city road at sunrise.",
    },
    priceTiers: {
      [SeatType.STANDARD]: 800,
      [SeatType.VIP]: 1500,
      [SeatType.ACCESSIBLE]: 600,
    },
    soldRatio: 0.3,
  },
  {
    slug: "harvest-music-festival",
    name: "Harvest Music Festival",
    subtitle: "Autumn edition",
    description: "A past festival weekend with acoustic stages and a late-night headliner.",
    category: "festivals",
    venue: "aurora",
    startsInDays: -20,
    durationHours: 6,
    salesStartInDays: -60,
    salesEndInDays: -21,
    publishedDaysAgo: 55,
    status: EventStatus.PUBLISHED,
    cover: {
      photo: "photo-1470229722913-7c0e2dbbafd3",
      alt: "A festival crowd in front of a brightly lit stage.",
    },
    priceTiers: {
      [SeatType.STANDARD]: 2200,
      [SeatType.VIP]: 3900,
      [SeatType.ACCESSIBLE]: 1500,
    },
    soldOut: true,
    // Expired placement: exercises the active-window filter in EventsService.
    placements: [
      {
        type: EventPlacementType.HOME_EVENTS,
        sortOrder: 99,
        startsInDays: -60,
        endsInDays: -10,
      },
    ],
  },
  {
    slug: "comedy-in-the-park",
    name: "Comedy in the Park",
    description: "A draft outdoor show waiting for a venue and date to be confirmed.",
    category: "comedy",
    venue: "atlas",
    startsInDays: 130,
    durationHours: 2,
    status: EventStatus.DRAFT,
    priceTiers: {
      [SeatType.STANDARD]: 900,
      [SeatType.VIP]: 1400,
      [SeatType.ACCESSIBLE]: 700,
    },
  },
  {
    slug: "the-last-encore",
    name: "The Last Encore",
    description: "A concert that was announced and later cancelled.",
    category: "concerts",
    venue: "aurora",
    startsInDays: 140,
    durationHours: 2.5,
    doorsMinutesBefore: 60,
    statusNotice:
      "This show was cancelled. All ticket purchases are refunded in full to the original payment method.",
    salesStartInDays: -20,
    salesEndInDays: 139,
    publishedDaysAgo: 30,
    status: EventStatus.CANCELLED,
    cover: {
      photo: "photo-1501386761578-eac5c94b800a",
      alt: "A concert hall before the doors open.",
    },
    priceTiers: {
      [SeatType.STANDARD]: 2800,
      [SeatType.VIP]: 5800,
      [SeatType.ACCESSIBLE]: 1800,
    },
    soldRatio: 0.5,
  },
  {
    slug: CUVILLIES_DEMO_EVENT_SLUG,
    name: "Cuvillies Chamber Recital",
    subtitle: "An evening at the Residenz",
    description:
      "A chamber music recital in Munich's historic Cuvillies Theater, with reserved seating across the floor, boxes, rings, and middle lodge.",
    category: "concerts",
    venue: CUVILLIES_VENUE_KEY,
    startsInDays: 30,
    durationHours: 2,
    doorsMinutesBefore: 45,
    salesStartInDays: -7,
    salesEndInDays: 29,
    publishedDaysAgo: 10,
    status: EventStatus.PUBLISHED,
    currencyCode: "EUR",
    timeZone: "Europe/Berlin",
    cover: {
      photo: "photo-1465847899084-d164df4dedc6",
      alt: "Warmly lit classical concert hall interior.",
    },
    priceTiers: {
      [SeatType.STANDARD]: 11000,
      [SeatType.VIP]: 18000,
      [SeatType.ACCESSIBLE]: 4500,
    },
    soldRatio: 0.15,
  },
  ...buildGeneratedEvents(),
];

/** Taipei is UTC+8; keep the displayed local clock time stable across seeds. */
function taipeiDate(now: Date, days: number, hour: number, minute: number): Date {
  const date = new Date(now.getTime() + days * DAY_MS);
  date.setUTCHours(hour - 8, minute, 0, 0);
  return date;
}

/** Stable pseudo-random value in [0, 1) used to spread sold seats across a venue. */
function hashToUnit(input: string): number {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 0xffffffff;
}

/** Builds the entire fake dataset without touching the database, for easy review/testing. */
export function createSeedPlan(now: Date = new Date(), newId: () => string = randomUUID): SeedPlan {
  const categories = CATEGORIES.map((category) => ({ id: newId(), ...category }));

  const venues: SeedPlan["venues"] = VENUES.map((venue) => ({
    id: newId(),
    slug: venue.slug,
    name: venue.name,
    address: venue.address,
    city: venue.city,
    region: venue.region,
    postalCode: venue.postalCode,
    mapUrl: venue.mapUrl,
    transitNote: venue.transitNote,
    accessibilityContact: venue.accessibilityContact,
    capacity: venue.capacity,
    mapWidth: venue.mapWidth ?? 1000,
    mapHeight: venue.mapHeight ?? 700,
  }));

  const venueByKey = new Map<string, SeedPlan["venues"][number]>();
  VENUES.forEach((venue, index) => {
    venueByKey.set(venue.key, venues[index]!);
  });

  const sections: SeedPlan["sections"] = [];
  const seats: SeedPlan["seats"] = [];
  const mapElements: SeedPlan["mapElements"] = [];
  const seatsByVenue = new Map<
    string,
    Array<{
      id: string;
      key: string;
      seatType: SeatType;
      sectionName: string;
      rowLabel: string;
      seatNumber: number;
    }>
  >();

  VENUES.forEach((venue, venueIndex) => {
    const venueId = venues[venueIndex]!.id;
    const venueSeats: Array<{
      id: string;
      key: string;
      seatType: SeatType;
      sectionName: string;
      rowLabel: string;
      seatNumber: number;
    }> = [];

    for (const element of venue.mapElements) {
      mapElements.push({
        id: newId(),
        venueId,
        type: element.type,
        name: element.name,
        sortOrder: element.sortOrder,
        mapPath: element.mapPath ?? null,
        x: element.x ?? null,
        y: element.y ?? null,
        width: element.width ?? null,
        height: element.height ?? null,
      });
    }

    venue.sections.forEach((section) => {
      const sectionId = newId();
      const seatGap = section.seatGap ?? 40;
      const paddingX = section.paddingX ?? 24;
      const paddingTop = section.paddingTop ?? 44;

      sections.push({
        id: sectionId,
        venueId,
        name: section.name,
        description: section.description,
        sortOrder: section.sortOrder,
        mapPath: section.mapPath,
        labelX: section.labelX,
        labelY: section.labelY,
      });

      for (let rowIndex = 0; rowIndex < section.rows; rowIndex += 1) {
        const rowLabel = String.fromCharCode(65 + rowIndex);

        for (let seatNumber = 1; seatNumber <= section.seatsPerRow; seatNumber += 1) {
          const naturalKey = `${rowLabel}${seatNumber}`;
          const seatType = section.accessibleSeats?.includes(naturalKey)
            ? SeatType.ACCESSIBLE
            : section.seatType;
          const seat = {
            id: newId(),
            sectionId,
            rowLabel,
            seatNumber,
            seatType,
            positionX: section.originX + paddingX + (seatNumber - 1) * seatGap + seatGap / 2,
            positionY: section.originY + paddingTop + rowIndex * seatGap + seatGap / 2,
          };
          seats.push(seat);
          venueSeats.push({
            id: seat.id,
            key: `${venue.key}:${section.key}:${naturalKey}`,
            seatType,
            sectionName: section.name,
            rowLabel,
            seatNumber,
          });
        }
      }
    });

    seatsByVenue.set(venue.key, venueSeats);
  });

  // Cuvillies Theater: explicit floorplan-sourced venue (not grid-generated).
  {
    const floorplan = cuvilliesFloorplan as CuvilliesFloorplan;
    const venueId = newId();
    const cuvilliesVenue = {
      id: venueId,
      slug: floorplan.venue.slug,
      name: floorplan.venue.name,
      address: floorplan.venue.address,
      city: floorplan.venue.city,
      region: floorplan.venue.region,
      postalCode: floorplan.venue.postalCode,
      mapUrl: floorplan.venue.mapUrl,
      transitNote: floorplan.venue.transitNote,
      accessibilityContact: floorplan.venue.accessibilityContact,
      capacity: 525,
      mapWidth: Math.ceil(floorplan.venue.mapWidth),
      mapHeight: Math.ceil(floorplan.venue.mapHeight),
    };
    venues.push(cuvilliesVenue);
    venueByKey.set(CUVILLIES_VENUE_KEY, cuvilliesVenue);

    floorplan.outlinePaths.forEach((outline, index) => {
      mapElements.push({
        id: newId(),
        venueId,
        type: outline.type as "STAGE" | "PITCH" | "COURT" | "AISLE" | "ENTRANCE" | "OTHER",
        name: "Outline",
        sortOrder: index + 1,
        mapPath: outline.d,
        x: null,
        y: null,
        width: null,
        height: null,
      });
    });

    const sectionIdByName = new Map<string, string>();
    floorplan.sections.forEach((section, index) => {
      const sectionId = newId();
      sectionIdByName.set(section.name, sectionId);
      sections.push({
        id: sectionId,
        venueId,
        name: section.name,
        description: "",
        sortOrder: index + 1,
        mapPath: null,
        labelX: null,
        labelY: null,
      });
    });

    const venueSeats: Array<{
      id: string;
      key: string;
      seatType: SeatType;
      sectionName: string;
      rowLabel: string;
      seatNumber: number;
    }> = [];

    for (const seat of floorplan.seats) {
      const sectionId = sectionIdByName.get(seat.sectionName);
      if (!sectionId) {
        throw new Error(`Cuvillies floorplan references unknown section ${seat.sectionName}`);
      }
      const seatType = getCuvilliesSeatType({
        sectionName: seat.sectionName,
        rowLabel: seat.rowLabel,
        seatNumber: seat.seatNumber,
      });
      const seatId = newId();
      seats.push({
        id: seatId,
        sectionId,
        rowLabel: seat.rowLabel,
        seatNumber: seat.seatNumber,
        seatType,
        positionX: seat.positionX,
        positionY: seat.positionY,
      });
      venueSeats.push({
        id: seatId,
        key: `${CUVILLIES_VENUE_KEY}:${seat.sectionId}:${seat.rowLabel}${seat.seatNumber}`,
        seatType,
        sectionName: seat.sectionName,
        rowLabel: seat.rowLabel,
        seatNumber: seat.seatNumber,
      });
    }

    seatsByVenue.set(CUVILLIES_VENUE_KEY, venueSeats);
  }

  const events: SeedPlan["events"] = [];
  const placements: SeedPlan["placements"] = [];
  const eventPriceTiers: SeedPlan["eventPriceTiers"] = [];
  const eventSeats: SeedPlan["eventSeats"] = [];

  const tierMeta: Array<{ seatType: SeatType; name: string; sortOrder: number }> = [
    { seatType: SeatType.VIP, name: "VIP", sortOrder: 1 },
    { seatType: SeatType.STANDARD, name: "Standard", sortOrder: 2 },
    { seatType: SeatType.ACCESSIBLE, name: "Accessible", sortOrder: 3 },
  ];

  for (const definition of EVENTS) {
    const category = categories.find(({ slug }) => slug === definition.category);
    const venue = venueByKey.get(definition.venue);
    const venueSeats = seatsByVenue.get(definition.venue);

    if (!category || !venue || !venueSeats) {
      throw new Error(`Invalid seed definition for ${definition.slug}`);
    }

    const startsAt = taipeiDate(now, definition.startsInDays, 19, 30);
    const event = {
      id: newId(),
      slug: definition.slug,
      name: definition.name,
      subtitle: definition.subtitle ?? null,
      description: definition.description,
      currencyCode: definition.currencyCode ?? "TWD",
      status: definition.status,
      coverImageUrl: definition.cover ? unsplash(definition.cover.photo) : null,
      coverImageAlt: definition.cover?.alt ?? null,
      timeZone: definition.timeZone ?? "Asia/Taipei",
      startsAt,
      endsAt: new Date(startsAt.getTime() + definition.durationHours * 3_600_000),
      doorsAt: new Date(startsAt.getTime() - (definition.doorsMinutesBefore ?? 60) * 60_000),
      minimumAge: definition.minimumAge ?? null,
      statusNotice: definition.statusNotice ?? null,
      salesStartsAt:
        definition.salesStartInDays === undefined
          ? null
          : taipeiDate(now, definition.salesStartInDays, 10, 0),
      salesEndsAt:
        definition.salesEndInDays === undefined
          ? null
          : taipeiDate(now, definition.salesEndInDays, 23, 59),
      publishedAt:
        definition.publishedDaysAgo === undefined
          ? null
          : taipeiDate(now, -definition.publishedDaysAgo, 10, 0),
      venueId: venue.id,
      categoryId: category.id,
    };
    events.push(event);

    const tierIdByName = new Map<string, string>();
    if (definition.slug === CUVILLIES_DEMO_EVENT_SLUG) {
      for (const tier of CUVILLIES_TIER_ORDER) {
        const id = newId();
        tierIdByName.set(tier.name, id);
        eventPriceTiers.push({
          id,
          eventId: event.id,
          name: tier.name,
          description: null,
          priceMinor: tier.priceMinor,
          sortOrder: tier.sortOrder,
        });
      }
    } else {
      for (const tier of tierMeta) {
        const id = newId();
        tierIdByName.set(tier.name, id);
        eventPriceTiers.push({
          id,
          eventId: event.id,
          name: tier.name,
          description: null,
          priceMinor: definition.priceTiers[tier.seatType],
          sortOrder: tier.sortOrder,
        });
      }
    }

    for (const placement of definition.placements ?? []) {
      placements.push({
        id: newId(),
        type: placement.type,
        sortOrder: placement.sortOrder,
        startsAt:
          placement.startsInDays === undefined
            ? null
            : taipeiDate(now, placement.startsInDays, 0, 0),
        endsAt:
          placement.endsInDays === undefined ? null : taipeiDate(now, placement.endsInDays, 23, 59),
        eventId: event.id,
      });
    }

    const soldRatio = definition.soldOut ? 1 : (definition.soldRatio ?? 0);
    const soldAt = new Date(startsAt.getTime() - 7 * DAY_MS);

    for (const seat of venueSeats) {
      const sold =
        soldRatio === 1 ||
        (soldRatio > 0 && hashToUnit(`${definition.slug}:${seat.key}`) < soldRatio);

      const tierName =
        definition.slug === CUVILLIES_DEMO_EVENT_SLUG
          ? getCuvilliesPriceTierName(
              {
                sectionName: seat.sectionName,
                rowLabel: seat.rowLabel,
                seatNumber: seat.seatNumber,
              },
              seat.seatType,
            )
          : tierMeta.find((tier) => tier.seatType === seat.seatType)?.name;

      if (!tierName) {
        throw new Error(`Missing price tier mapping for seat type ${seat.seatType}`);
      }
      const priceTierId = tierIdByName.get(tierName);
      if (!priceTierId) {
        throw new Error(`Missing price tier "${tierName}" for event ${definition.slug}`);
      }

      eventSeats.push({
        id: newId(),
        eventId: event.id,
        seatId: seat.id,
        priceTierId,
        status: sold ? EventSeatStatus.SOLD : EventSeatStatus.AVAILABLE,
        soldAt: sold ? soldAt : null,
      });
    }
  }

  return {
    categories,
    venues,
    sections,
    seats,
    events,
    placements,
    eventPriceTiers,
    mapElements,
    eventSeats,
  };
}
