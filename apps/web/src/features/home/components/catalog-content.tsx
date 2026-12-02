import Link from "next/link";

import { CatalogUnavailable } from "@/features/home/components/catalog-unavailable";
import { CategoryTabs } from "@/features/home/components/category-tabs";
import { EmptyState } from "@/features/home/components/empty-state";
import { EventCards } from "@/features/event/event-cards";
import { EventRows } from "@/features/event/event-rows";
import { MediaFrame } from "@/features/event/media-frame";
import { loadHomeCatalog } from "@/features/home/lib/catalog-loader";
import { loadCurrentDate } from "@/lib/date/current-date-loader";
import { formatEventDateTime } from "@/lib/format";
import { browseHref, eventHref } from "@/lib/routes";

const textLinkClassName =
  "type-small text-brand-ink focus-visible:outline-brand-ink underline decoration-1 underline-offset-[3px] hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2";

/** One cached catalog read feeds all four catalog-driven homepage regions. */
export async function CatalogContent() {
  const [catalogResult, now] = await Promise.all([loadHomeCatalog(), loadCurrentDate()]);

  if (catalogResult.status === "unavailable") {
    return <CatalogUnavailable message={catalogResult.message} />;
  }

  const { categories, events, announcements, featuredEvent } = catalogResult.data;
  const hero = featuredEvent ?? events[0] ?? announcements[0];
  const total = categories.reduce((sum, category) => sum + category.eventCount, 0);

  return (
    <div className="contents">
      <div data-slot="hero-media" className="col-span-4 md:col-span-4 lg:col-span-7">
        <MediaFrame
          src={hero?.image.src || undefined}
          alt={hero?.image.alt ?? ""}
          ratio="hero"
          sizes="(min-width: 1024px) 58vw, (min-width: 768px) 50vw, 100vw"
          date={hero ? { startsAt: hero.startsAt, timeZone: hero.timeZone } : undefined}
          preload={Boolean(hero)}
          loading="eager"
        />
        {hero ? (
          <div data-slot="hero-caption" className="mt-4">
            <p className="type-caption tabular text-slate">
              {formatEventDateTime(hero.startsAt, hero.timeZone)}
            </p>
            <Link
              href={eventHref(hero.slug, hero.id)}
              className="type-title-1 text-brand-ink focus-visible:outline-brand-ink mt-1 block underline-offset-[3px] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {hero.title}
            </Link>
            <p className="type-small text-slate mt-1">
              {hero.venue.name}, {hero.venue.city}
            </p>
          </div>
        ) : null}
      </div>

      <div className="col-span-4 md:col-span-8 lg:col-span-12">
        <CategoryTabs categories={categories} active={categories[0]?.slug} />

        <section className="py-12 md:py-16">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="type-display-3">On sale now</h2>
            <p className="type-small tabular text-slate">{total} events</p>
          </div>

          {events.length > 0 ? (
            <EventRows events={events} />
          ) : (
            <EmptyState
              title="No events on sale yet"
              description="Check back soon for tickets in your area."
              actionLabel="Browse events"
              href={browseHref()}
            />
          )}

          <div className="mt-6 flex justify-end">
            <Link href={browseHref()} className={textLinkClassName}>
              All {total} events
            </Link>
          </div>
        </section>

        <section className="py-12 md:py-16">
          <h2 className="type-display-3">Just announced</h2>
          {announcements.length > 0 ? (
            <EventCards events={announcements} now={now} />
          ) : (
            <EmptyState
              title="Nothing just announced"
              description="New announcements will appear here soon."
              actionLabel="Browse events"
              href={browseHref()}
            />
          )}
        </section>
      </div>
    </div>
  );
}
