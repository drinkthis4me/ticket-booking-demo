import Link from "next/link";
import { Button } from "@ticket-booking/ui/components/button";

import { CategoryTabs } from "@/features/home/components/category-tabs";
import { EventCard } from "@/features/home/components/event-card";
import { EventRow } from "@/features/home/components/event-row";
import { MediaFrame } from "@/features/home/components/media-frame";
import { TrustStrip } from "@/features/home/components/trust-strip";
import { homeCatalog, homeCategory } from "@/features/home/lib/catalog";
import { formatEventDateTime } from "@/lib/format";
import { browseHref, eventHref } from "@/lib/routes";

const secondaryActionClassName =
  "type-body text-brand-ink underline decoration-1 underline-offset-[3px] hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink";

export default function HomePage() {
  const { featured, events, announcements } = homeCatalog;

  return (
    <>
      <section className="page-container py-10 md:py-14 lg:py-16">
        <div className="grid-12 items-center gap-y-8">
          <div data-slot="hero-copy" className="col-span-4 md:col-span-4 lg:col-span-5">
            <h1 className="type-display-1">The seat is yours.</h1>
            <p className="type-body-lg text-slate mt-6 max-w-md">
              Concerts, comedy, theater, and the games that matter, sold straight from the box
              office.
            </p>
            <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center">
              <Button asChild size="lg" className="w-full md:w-auto">
                <Link href={browseHref()}>Browse events</Link>
              </Button>
              <Link href={browseHref({ range: "this-week" })} className={secondaryActionClassName}>
                See what&rsquo;s on this week
              </Link>
            </div>
          </div>

          <div data-slot="hero-media" className="col-span-4 md:col-span-4 lg:col-span-7">
            <MediaFrame
              src={featured.image?.src}
              alt={featured.image?.alt ?? ""}
              ratio="hero"
              sizes="(min-width: 1024px) 58vw, (min-width: 768px) 50vw, 100vw"
              date={{ startsAt: featured.startsAt, timeZone: featured.timeZone }}
              preload
              loading="eager"
            />
            <div data-slot="hero-caption" className="mt-4">
              <p className="type-caption tabular text-slate">
                {formatEventDateTime(featured.startsAt, featured.timeZone)}
              </p>
              <Link
                href={eventHref(featured.slug)}
                className="type-title-1 text-brand-ink focus-visible:outline-brand-ink mt-1 block underline-offset-[3px] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {featured.title}
              </Link>
              <p className="type-small text-slate mt-1">
                {featured.venue}, {featured.city}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="page-container">
        <CategoryTabs categories={homeCatalog.categories} active={homeCategory} />
      </div>

      <section className="page-container py-12 md:py-16">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="type-display-3">On sale now</h2>
          <p className="type-small tabular text-slate">{homeCatalog.totalEvents} events</p>
        </div>

        <ul className="border-ash mt-6 border-b">
          {events.map((event) => (
            <li key={event.slug}>
              <EventRow event={event} />
            </li>
          ))}
        </ul>

        <div className="mt-6 flex justify-end">
          <Link
            href={browseHref()}
            className="type-small text-brand-ink focus-visible:outline-brand-ink underline decoration-1 underline-offset-[3px] hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            All {homeCatalog.totalEvents} events
          </Link>
        </div>
      </section>

      <section className="page-container py-12 md:py-16">
        <h2 className="type-display-3">Just announced</h2>
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {announcements.map((announcement) => (
            <EventCard key={announcement.slug} announcement={announcement} />
          ))}
        </div>
      </section>

      <section className="page-container py-10 md:py-12">
        <TrustStrip />
      </section>
    </>
  );
}
