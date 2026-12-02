import type { EventDetailDto } from "@ticket-booking/types";
import Link from "next/link";

import { categoryHref, routes } from "@/lib/routes";

const crumbLinkClassName =
  "hover:underline underline-offset-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink";

/** `Home / Concerts / Event title`, 12px Slate with slash separators. */
export function EventDetailBreadcrumb({ event }: { event: EventDetailDto }) {
  return (
    <nav aria-label="Breadcrumb" data-slot="event-detail-breadcrumb">
      <ol className="type-caption text-slate flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <li>
          <Link href={routes.home} className={crumbLinkClassName}>
            Home
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li>
          <Link href={categoryHref(event.category.slug)} className={crumbLinkClassName}>
            {event.category.name}
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li aria-current="page" className="min-w-0">
          {event.title}
        </li>
      </ol>
    </nav>
  );
}
