import type { EventDetailDto } from "@ticket-booking/types";

import { EventDetailAbout } from "./event-detail-about";
import { EventDetailBarCta } from "./event-detail-cta";
import { EventDetailBreadcrumb } from "./event-detail-breadcrumb";
import { EventDetailFacts } from "./event-detail-facts";
import { EventDetailHero } from "./event-detail-hero";
import { EventDetailNotice } from "./event-detail-notice";
import { EventDetailSections } from "./event-detail-sections";

/** Assembled event detail page, stacked at compact and media/info at md and up. */
export function EventDetailPage({ event }: { event: EventDetailDto }) {
  return (
    <div className="page-container pt-8 pb-24 md:pt-12 md:pb-16" data-slot="event-detail">
      <EventDetailBreadcrumb event={event} />

      <div className="mt-8 md:mt-12">
        <EventDetailHero event={event} />
      </div>

      <div className="grid-12 mt-12 md:mt-16">
        <div className="col-span-4 space-y-12 md:col-span-8 lg:col-span-12">
          <EventDetailNotice event={event} />
          <EventDetailAbout description={event.description} />
          <EventDetailSections
            sections={event.sections}
            currencyCode={event.ticketing.currencyCode}
            ticketing={event.ticketing}
          />
          <EventDetailFacts event={event} />
        </div>
      </div>

      <EventDetailBarCta event={event} />
    </div>
  );
}
