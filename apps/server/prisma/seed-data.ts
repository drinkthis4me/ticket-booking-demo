import { randomUUID } from "node:crypto";
import {
  EventPlacementType,
  EventSeatStatus,
  EventStatus,
  SeatType,
} from "../src/generated/prisma/enums";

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
  }>;
  sections: Array<{
    id: string;
    venueId: string;
    name: string;
    description: string;
    sortOrder: number;
  }>;
  seats: Array<{
    id: string;
    sectionId: string;
    rowLabel: string;
    seatNumber: string;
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
  eventSeats: Array<{
    id: string;
    eventId: string;
    seatId: string;
    priceMinor: number;
    status: EventSeatStatus;
    soldAt: Date | null;
  }>;
};

const CATEGORIES = [
  { slug: "concerts", name: "Concerts", sortOrder: 1 },
  { slug: "comedy", name: "Comedy", sortOrder: 2 },
  { slug: "theater", name: "Theater", sortOrder: 3 },
  { slug: "sports", name: "Sports", sortOrder: 4 },
  { slug: "festivals", name: "Festivals", sortOrder: 5 },
];

const VENUES: VenueDefinition[] = [
  {
    key: "aurora",
    slug: "aurora-arena-taipei",
    name: "Aurora Arena Taipei",
    address: "88 Songzhi Road, Xinyi District",
    city: "Taipei",
    region: "Taipei City",
    postalCode: "110",
    mapUrl: "https://maps.example.com/aurora-arena-taipei",
    transitNote: "Metro Taipei 101 Station, exit 4.",
    accessibilityContact: "access@aurora.example",
    capacity: 1000,
    sections: [
      {
        key: "vip",
        name: "VIP Front",
        description: "Reserved seats closest to the stage.",
        sortOrder: 1,
        rows: 2,
        seatsPerRow: 10,
        seatType: SeatType.VIP,
      },
      {
        key: "floor",
        name: "Main Floor",
        description: "Standard floor seating.",
        sortOrder: 2,
        rows: 4,
        seatsPerRow: 10,
        seatType: SeatType.STANDARD,
        accessibleSeats: ["A1", "A2"],
      },
      {
        key: "balcony",
        name: "Upper Balcony",
        description: "Elevated panoramic view.",
        sortOrder: 3,
        rows: 4,
        seatsPerRow: 10,
        seatType: SeatType.STANDARD,
      },
    ],
  },
  {
    key: "riverbend",
    slug: "riverbend-theatre",
    name: "Riverbend Theatre",
    address: "12 Dihua Street, Datong District",
    city: "Taipei",
    region: "Taipei City",
    postalCode: "103",
    mapUrl: "https://maps.example.com/riverbend-theatre",
    transitNote: "Metro Minquan W. Rd Station, exit 2.",
    accessibilityContact: "access@riverbend.example",
    capacity: 600,
    sections: [
      {
        key: "orchestra",
        name: "Orchestra",
        description: "Main audience seating near the stage.",
        sortOrder: 1,
        rows: 3,
        seatsPerRow: 12,
        seatType: SeatType.STANDARD,
        accessibleSeats: ["A1"],
      },
      {
        key: "mezzanine",
        name: "Mezzanine",
        description: "Raised rear seating with a clear view.",
        sortOrder: 2,
        rows: 2,
        seatsPerRow: 12,
        seatType: SeatType.VIP,
      },
    ],
  },
  {
    key: "lantern",
    slug: "lantern-hall",
    name: "Lantern Hall",
    address: "6 Chengdu Road, Wanhua District",
    city: "Taipei",
    region: "Taipei City",
    postalCode: "108",
    mapUrl: "https://maps.example.com/lantern-hall",
    transitNote: "Metro Ximen Station, exit 6.",
    accessibilityContact: "access@lantern.example",
    capacity: 600,
    sections: [
      {
        key: "stalls",
        name: "Stalls",
        description: "Main audience seating.",
        sortOrder: 1,
        rows: 4,
        seatsPerRow: 10,
        seatType: SeatType.STANDARD,
        accessibleSeats: ["A1"],
      },
      {
        key: "gallery",
        name: "Gallery",
        description: "Side gallery seating.",
        sortOrder: 2,
        rows: 2,
        seatsPerRow: 10,
        seatType: SeatType.VIP,
      },
    ],
  },
  {
    key: "harbor",
    slug: "harbor-lights-pavilion",
    name: "Harbor Lights Pavilion",
    address: "3 Maritime Avenue, Lingya District",
    city: "Kaohsiung",
    region: "Kaohsiung City",
    postalCode: "801",
    mapUrl: "https://maps.example.com/harbor-lights-pavilion",
    transitNote: "Light Rail C1 Station, two-minute walk.",
    accessibilityContact: "access@harborlights.example",
    capacity: 500,
    sections: [
      {
        key: "floor",
        name: "Floor",
        description: "Open floor and seated blocks.",
        sortOrder: 1,
        rows: 3,
        seatsPerRow: 10,
        seatType: SeatType.STANDARD,
        accessibleSeats: ["A1", "A2"],
      },
      {
        key: "balcony",
        name: "Balcony",
        description: "Elevated viewing deck.",
        sortOrder: 2,
        rows: 2,
        seatsPerRow: 10,
        seatType: SeatType.STANDARD,
      },
    ],
  },
  {
    key: "atlas",
    slug: "atlas-comedy-room",
    name: "Atlas Comedy Room",
    address: "21 Lane 42, Zhongxiao East Road",
    city: "Taipei",
    region: "Taipei City",
    postalCode: "106",
    mapUrl: "https://maps.example.com/atlas-comedy-room",
    transitNote: "Metro Zhongxiao Fuxing Station, exit 3.",
    accessibilityContact: "access@atlas.example",
    capacity: 240,
    sections: [
      {
        key: "main",
        name: "Main Room",
        description: "Intimate cabaret seating.",
        sortOrder: 1,
        rows: 3,
        seatsPerRow: 8,
        seatType: SeatType.STANDARD,
        accessibleSeats: ["A1"],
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
  { word: "Cobalt", subject: "Playhouse", category: "theater", venue: "lantern" },
  { word: "Crimson", subject: "Track Meet", category: "sports", venue: "aurora" },
  { word: "Golden", subject: "Arts Festival", category: "festivals", venue: "harbor" },
  { word: "Silver", subject: "Jazz Session", category: "concerts", venue: "riverbend" },
  { word: "Velvet", subject: "Sketch Night", category: "comedy", venue: "atlas" },
  { word: "Ivory", subject: "Stage Play", category: "theater", venue: "lantern" },
  { word: "Neon", subject: "City Games", category: "sports", venue: "harbor" },
  { word: "Copper", subject: "Light Festival", category: "festivals", venue: "lantern" },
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
    venue: "lantern",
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
    venue: "harbor",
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
    venue: "lantern",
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
    venue: "lantern",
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
    venue: "harbor",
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
    venue: "harbor",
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

  const venues = VENUES.map(
    ({
      key: _key,
      slug,
      name,
      address,
      city,
      region,
      postalCode,
      mapUrl,
      transitNote,
      accessibilityContact,
      capacity,
    }) => ({
      id: newId(),
      slug,
      name,
      address,
      city,
      region,
      postalCode,
      mapUrl,
      transitNote,
      accessibilityContact,
      capacity,
    }),
  );

  const sections: SeedPlan["sections"] = [];
  const seats: SeedPlan["seats"] = [];
  const seatsByVenue = new Map<string, Array<{ id: string; key: string; seatType: SeatType }>>();

  VENUES.forEach((venue, venueIndex) => {
    const venueId = venues[venueIndex]!.id;
    const venueSeats: Array<{ id: string; key: string; seatType: SeatType }> = [];

    venue.sections.forEach((section) => {
      const sectionId = newId();
      sections.push({
        id: sectionId,
        venueId,
        name: section.name,
        description: section.description,
        sortOrder: section.sortOrder,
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
            seatNumber: String(seatNumber),
            seatType,
            positionX: (seatNumber - 1) * 40,
            positionY: rowIndex * 40,
          };
          seats.push(seat);
          venueSeats.push({
            id: seat.id,
            key: `${venue.key}:${section.key}:${naturalKey}`,
            seatType,
          });
        }
      }
    });

    seatsByVenue.set(venue.key, venueSeats);
  });

  const events: SeedPlan["events"] = [];
  const placements: SeedPlan["placements"] = [];
  const eventSeats: SeedPlan["eventSeats"] = [];

  for (const definition of EVENTS) {
    const category = categories.find(({ slug }) => slug === definition.category);
    const venueIndex = VENUES.findIndex(({ key }) => key === definition.venue);
    const venue = venues[venueIndex];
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

      eventSeats.push({
        id: newId(),
        eventId: event.id,
        seatId: seat.id,
        priceMinor: definition.priceTiers[seat.seatType],
        status: sold ? EventSeatStatus.SOLD : EventSeatStatus.AVAILABLE,
        soldAt: sold ? soldAt : null,
      });
    }
  }

  return { categories, venues, sections, seats, events, placements, eventSeats };
}
