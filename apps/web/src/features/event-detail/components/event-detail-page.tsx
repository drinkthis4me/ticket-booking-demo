import { Suspense, type ReactNode } from "react";
import type { EventDetailDto } from "@ticket-booking/types";

import { EventDetailAbout } from "./event-detail-about";
import { EventDetailBarCta, EventDetailBarCtaFallback } from "./event-detail-cta";
import { EventDetailBreadcrumb } from "./event-detail-breadcrumb";
import { EventDetailFacts } from "./event-detail-facts";
import { EventDetailHero } from "./event-detail-hero";
import { EventDetailNotice } from "./event-detail-notice";

type EventDetailPageProps = {
  event: EventDetailDto;
  /** Streamed inventory island (sections/prices/availability). */
  sections?: ReactNode;
};

export function EventDetailPage({ event, sections }: EventDetailPageProps) {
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
          {sections}
          <EventDetailFacts event={event} />
        </div>
      </div>

      <Suspense fallback={<EventDetailBarCtaFallback />}>
        <EventDetailBarCta event={event} />
      </Suspense>
    </div>
  );
}
