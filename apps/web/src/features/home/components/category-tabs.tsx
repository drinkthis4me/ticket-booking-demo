import type { CategoryDto } from "@ticket-booking/types";
import Link from "next/link";

import { categoryHref } from "@/lib/routes";

type CategoryTabsProps = {
  categories: CategoryDto[];
  active?: string;
};

/**
 * Functional category links, not tab panels
 */
export function CategoryTabs({ categories, active = "concerts" }: CategoryTabsProps) {
  return (
    <nav aria-label="Categories" className="border-ash border-b">
      {categories.length === 0 ? (
        <p className="type-small text-slate py-3">No categories available yet.</p>
      ) : (
        <ul className="no-scrollbar -mb-px flex gap-6 overflow-x-auto md:gap-8">
          {categories.map((category) => {
            const current = category.slug === active;

            return (
              <li key={category.slug} className="shrink-0">
                <Link
                  href={categoryHref(category.slug)}
                  aria-current={current ? "page" : undefined}
                  className={`focus-visible:outline-brand-ink inline-block border-b-2 pb-3 text-sm font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    current
                      ? "border-brand-ink text-brand-ink"
                      : "text-brand-ink hover:text-ink-hover border-transparent"
                  }`}
                >
                  {category.name}{" "}
                  <span className="tabular text-slate">({category.eventCount})</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}
