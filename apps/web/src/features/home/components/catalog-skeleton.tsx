export function CatalogSkeleton() {
  return (
    <div className="contents" data-slot="catalog-skeleton">
      <div data-slot="hero-media-skeleton" className="col-span-4 md:col-span-4 lg:col-span-7">
        <div className="bg-concrete aspect-4/3 md:aspect-video" aria-hidden="true" />
        <div className="mt-4 space-y-2" aria-hidden="true">
          <div className="bg-concrete h-3 w-40" />
          <div className="bg-concrete h-5 w-64" />
          <div className="bg-concrete h-3 w-48" />
        </div>
      </div>

      <div className="col-span-4 md:col-span-8 lg:col-span-12">
        <div
          data-slot="categories-skeleton"
          className="border-ash flex gap-6 border-b pb-3"
          aria-hidden="true"
        >
          <div className="bg-concrete h-4 w-24" />
          <div className="bg-concrete h-4 w-20" />
          <div className="bg-concrete h-4 w-20" />
          <div className="bg-concrete h-4 w-16" />
          <div className="bg-concrete h-4 w-24" />
        </div>

        <section className="py-12 md:py-16">
          <div
            className="border-brand-ink flex items-baseline justify-between border-b-2 pb-2"
            aria-hidden="true"
          >
            <span className="type-display-3">On sale now</span>
            <span className="type-small text-slate">&nbsp;</span>
          </div>
          <ul
            className="border-ash mt-6 flex flex-col gap-4 border-b"
            data-slot="events-skeleton"
            aria-hidden="true"
          >
            {[0, 1, 2, 3].map((row) => (
              <li
                key={row}
                className="border-ash flex min-h-25 items-center gap-3 border-t md:min-h-30"
              >
                <div className="bg-concrete h-25 w-25 shrink-0 md:h-30 md:w-30" />
                <div className="bg-concrete h-8 w-25 shrink-0 md:h-8 md:w-16" />
                <div className="flex flex-1 flex-col gap-2">
                  <div className="bg-concrete h-4 w-2/3" />
                  <div className="bg-concrete h-3 w-1/2" />
                </div>
                <div className="bg-concrete h-5 w-16 shrink-0" />
              </li>
            ))}
          </ul>
        </section>

        <section className="py-12 md:py-16">
          <h2 className="type-display-3 border-brand-ink border-b-2 pb-2" aria-hidden="true">
            Just announced
          </h2>
          <div
            className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3"
            data-slot="announcements-skeleton"
            aria-hidden="true"
          >
            {[0, 1, 2].map((card) => (
              <div key={card}>
                <div className="bg-concrete aspect-video" />
                <div className="mt-4 space-y-2">
                  <div className="bg-concrete h-3 w-20" />
                  <div className="bg-concrete h-5 w-3/4" />
                  <div className="bg-concrete h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
