type CatalogUnavailableProps = {
  message: string;
};

/** Section-shaped fallback for an expected catalog API failure. */
export function CatalogUnavailable({ message }: CatalogUnavailableProps) {
  return (
    <div className="contents" data-slot="catalog-unavailable">
      <div data-slot="hero-media-fallback" className="col-span-4 md:col-span-4 lg:col-span-7">
        <div className="bg-concrete aspect-4/3 md:aspect-video" aria-hidden="true" />
        <div data-slot="hero-caption-fallback" className="mt-4">
          <p className="type-caption text-slate">Featured event unavailable</p>
        </div>
      </div>

      <div className="col-span-4 md:col-span-8 lg:col-span-12">
        <div className="py-6" role="alert">
          <p className="type-caption text-signal">Something went wrong</p>
          <p className="type-small text-slate mt-1 max-w-[52ch]">{message}</p>
        </div>

        <nav
          aria-label="Categories"
          className="border-ash border-b py-3"
          data-slot="categories-fallback"
        >
          <p className="type-small text-slate">Categories unavailable</p>
        </nav>

        <section className="py-12 md:py-16">
          <h2 className="type-display-3">On sale now</h2>
          <p className="type-small text-slate mt-6" data-slot="events-fallback">
            Events unavailable
          </p>
        </section>

        <section className="py-12 md:py-16">
          <h2 className="type-display-3">Just announced</h2>
          <p className="type-small text-slate mt-8" data-slot="announcements-fallback">
            Announcements unavailable
          </p>
        </section>
      </div>
    </div>
  );
}
