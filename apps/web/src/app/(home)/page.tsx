import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@ticket-booking/ui/components/button";

import { CatalogContent } from "@/features/home/components/catalog-content";
import { CatalogSkeleton } from "@/features/home/components/catalog-skeleton";
import { TrustStrip } from "@/features/home/components/trust-strip";
import { browseHref } from "@/lib/routes";

const secondaryActionClassName =
  "type-body text-brand-ink underline decoration-1 underline-offset-[3px] hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink";

export default async function HomePage() {
  return (
    <>
      <div className="page-container">
        <div className="grid-12 items-center gap-y-8 py-10 md:py-14 lg:py-16">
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

          <Suspense fallback={<CatalogSkeleton />}>
            <CatalogContent />
          </Suspense>
        </div>
      </div>

      <section className="page-container py-10 md:py-12">
        <TrustStrip />
      </section>
    </>
  );
}
