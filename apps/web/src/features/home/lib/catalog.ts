/**
 * Typed catalog fixture for the home page.
 *
 * This module is the seam for the later events API: the page reads only from
 * `homeCatalog`, so swapping the source does not touch the components.
 *
 * Source content: apps/web/DESIGN.md §13.5.
 */

export const categorySlugs = ["concerts", "comedy", "theater", "sports", "festivals"] as const;

export type CategorySlug = (typeof categorySlugs)[number];

export const availabilityStates = ["low", "sold-out"] as const;

export type EventAvailability = (typeof availabilityStates)[number];

export type EventImage = {
  src: string;
  alt: string;
};

export type Category = {
  slug: CategorySlug;
  name: string;
  count: number;
};

export type EventSummary = {
  slug: string;
  title: string;
  category: CategorySlug;
  /** ISO 8601 instant with the venue's UTC offset. */
  startsAt: string;
  /** IANA time zone for the venue. */
  timeZone: string;
  venue: string;
  city: string;
  /** All-in starting price in minor units. */
  priceFromMinor: number;
  currency: "USD";
  availability?: EventAvailability;
  /** Known inventory count; not rendered on the home page. */
  seatsLeft?: number;
  image?: EventImage;
};

export type Announcement = Omit<EventSummary, "priceFromMinor"> & {
  priceFromMinor?: number;
  /** Shown only when no price is published yet. */
  onSaleAt?: string;
};

export type HomeCatalog = {
  totalEvents: number;
  categories: Category[];
  featured: EventSummary;
  events: EventSummary[];
  announcements: Announcement[];
};

const unsplash = (photo: string) =>
  `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=1600&q=80`;

const events: EventSummary[] = [
  {
    slug: "mira-sol-night-bloom-tour",
    title: "Mira Sol: Night Bloom Tour",
    category: "concerts",
    startsAt: "2027-03-13T20:00:00-05:00",
    timeZone: "America/New_York",
    venue: "Meridian Theatre",
    city: "Washington, DC",
    priceFromMinor: 6400,
    currency: "USD",
    availability: "low",
    seatsLeft: 38,
    image: {
      src: unsplash("photo-1768369109924-6adf39593bd0"),
      alt: "Mira Sol performing under blue stage light.",
    },
  },
  {
    slug: "indigo-hours",
    title: "Indigo Hours",
    category: "concerts",
    startsAt: "2027-03-19T19:30:00-04:00",
    timeZone: "America/New_York",
    venue: "Pier 14 Ballroom",
    city: "Baltimore, MD",
    priceFromMinor: 3800,
    currency: "USD",
    availability: "sold-out",
    image: {
      src: unsplash("photo-1501386761578-eac5c94b800a"),
      alt: "Indigo Hours playing to a packed ballroom.",
    },
  },
  {
    slug: "the-lantern-room-winter-program",
    title: "The Lantern Room: Winter Program",
    category: "theater",
    startsAt: "2027-03-21T18:00:00-04:00",
    timeZone: "America/New_York",
    venue: "Meridian Theatre",
    city: "Washington, DC",
    priceFromMinor: 5200,
    currency: "USD",
    image: {
      src: unsplash("photo-1503095396549-807759245b35"),
      alt: "A dark theater stage lit by a single warm spot.",
    },
  },
  {
    slug: "sable-arcade",
    title: "Sable Arcade",
    category: "concerts",
    startsAt: "2027-04-03T21:00:00-04:00",
    timeZone: "America/New_York",
    venue: "Harbor Lights Pavilion",
    city: "Norfolk, VA",
    priceFromMinor: 4500,
    currency: "USD",
    image: {
      src: unsplash("photo-1516450360452-9312f5e86fc7"),
      alt: "Sable Arcade silhouetted against a wall of stage lights.",
    },
  },
  {
    slug: "northbound-comedy-night",
    title: "Northbound Comedy Night",
    category: "comedy",
    startsAt: "2027-04-08T20:00:00-04:00",
    timeZone: "America/New_York",
    venue: "Atlas Room",
    city: "Washington, DC",
    priceFromMinor: 2900,
    currency: "USD",
    image: {
      src: unsplash("photo-1516280440614-37939bbacd81"),
      alt: "A microphone waiting on a small comedy club stage.",
    },
  },
  {
    slug: "meridian-symphony-rachmaninoff",
    title: "Meridian Symphony: Rachmaninoff",
    category: "concerts",
    startsAt: "2027-04-17T19:00:00-04:00",
    timeZone: "America/New_York",
    venue: "Meridian Concert Hall",
    city: "Washington, DC",
    priceFromMinor: 3500,
    currency: "USD",
    image: {
      src: unsplash("photo-1465847899084-d164df4dedc6"),
      alt: "A full orchestra tuning under warm hall lighting.",
    },
  },
  {
    slug: "capital-derby",
    title: "Capital Derby",
    category: "sports",
    startsAt: "2027-05-02T15:00:00-04:00",
    timeZone: "America/New_York",
    venue: "Foundry Arena",
    city: "Washington, DC",
    priceFromMinor: 5800,
    currency: "USD",
    // Leave out image for fallback testing
  },
];

function sampleEvent(slug: string): EventSummary {
  const event = events.find((item) => item.slug === slug);

  if (!event) {
    throw new Error(`Missing sample event: ${slug}`);
  }

  return event;
}

/**
 * The sample events are fictional; the cities are real and all sample venues
 * sit in the Eastern time zone.
 */
export const homeCatalog: HomeCatalog = {
  totalEvents: 275,
  categories: [
    { slug: "concerts", name: "Concerts", count: 128 },
    { slug: "comedy", name: "Comedy", count: 46 },
    { slug: "theater", name: "Theater", count: 31 },
    { slug: "sports", name: "Sports", count: 52 },
    { slug: "festivals", name: "Festivals", count: 18 },
  ],
  featured: sampleEvent("mira-sol-night-bloom-tour"),
  events,
  announcements: [
    { ...sampleEvent("sable-arcade"), onSaleAt: "2027-02-01T10:00:00-05:00" },
    { ...sampleEvent("northbound-comedy-night"), onSaleAt: "2027-02-08T10:00:00-05:00" },
    { ...sampleEvent("meridian-symphony-rachmaninoff"), onSaleAt: "2027-02-16T10:00:00-05:00" },
  ],
};

export const homeCategory = homeCatalog.categories[0]?.slug ?? "concerts";
