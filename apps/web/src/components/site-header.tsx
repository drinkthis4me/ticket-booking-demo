import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@ticket-booking/ui/components/button";

import { browseHref, routes, searchHref } from "@/lib/routes";

import { CompactHeader } from "./compact-header";
import { Wordmark } from "./wordmark";

const navigation = [
  { label: "Events", href: browseHref() },
  { label: "Venues", href: routes.venues },
  { label: "My tickets", href: routes.tickets },
];

const navLinkClassName =
  "type-small text-brand-ink no-underline hover:underline hover:decoration-2 hover:underline-offset-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink";

/**
 * Sticky opaque paper header: 56px compact, 64px from `md`. Wide navigation
 * starts at `md`; the full 320px search field appears at `lg`. Below `md` all
 * controls collapse into the single compact sheet island.
 */
export function SiteHeader() {
  return (
    <header className="border-ash bg-paper sticky top-0 z-20 h-14 border-b md:h-16">
      <div className="page-container flex h-full items-center justify-between gap-6">
        <Wordmark />

        <div className="hidden items-center gap-6 md:flex">
          <nav aria-label="Main" className="flex items-center gap-6">
            {navigation.map((item) => (
              <Link key={item.label} href={item.href} className={navLinkClassName}>
                {item.label}
              </Link>
            ))}
          </nav>

          <search className="hidden flex-col lg:flex">
            <form action={searchHref()} method="get">
              <label htmlFor="site-search" className="type-caption text-brand-ink mb-1 block">
                Search events, artists, venues
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="site-search"
                  name="q"
                  type="search"
                  autoComplete="off"
                  className="border-line-strong text-brand-ink placeholder:text-slate focus-visible:outline-brand-ink h-10 w-80 border bg-white px-3 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2"
                />
                <Button type="submit" variant="secondary" size="md">
                  Search
                </Button>
              </div>
            </form>
          </search>

          <Link
            href={searchHref()}
            aria-label="Search events"
            className="text-brand-ink hover:bg-concrete focus-visible:outline-brand-ink inline-flex h-10 w-10 items-center justify-center focus-visible:outline-2 lg:hidden"
          >
            <Search className="size-5" aria-hidden="true" />
          </Link>

          <Link href={routes.signIn} className={navLinkClassName}>
            Sign in
          </Link>
        </div>

        <CompactHeader />
      </div>
    </header>
  );
}
