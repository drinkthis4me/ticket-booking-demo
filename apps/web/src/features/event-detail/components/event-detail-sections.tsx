"use client";

import { useState } from "react";
import Link from "next/link";
import type { SectionInventoryDto } from "@ticket-booking/types";
import { Button } from "@ticket-booking/ui/components/button";
import { StatusLabel } from "@ticket-booking/ui/components/status-label";

import { formatPrice } from "@/lib/format";

import { sectionAvailabilityLabel } from "../lib/format-event-detail";

const VISIBLE_SECTION_LIMIT = 8;

function SectionAvailability({ section }: { section: SectionInventoryDto }) {
  const state = sectionAvailabilityLabel(section);

  if (state.kind === "count") {
    return <span className="type-caption text-slate tabular">{state.label}</span>;
  }

  return <StatusLabel variant={state.variant}>{state.label}</StatusLabel>;
}

function sectionAction(section: SectionInventoryDto) {
  switch (section.availability) {
    case "available":
    case "low":
      return { label: "Select", disabled: false };
    case "sold_out":
      return { label: "Sold out", disabled: true };
    case "not_available":
      return { label: "Not available", disabled: true };
    case "temporarily_unavailable":
      return { label: "Unavailable", disabled: true };
  }
}

interface EventDetailSectionsProps {
  sections: SectionInventoryDto[];
  currencyCode: string;
  seatsHref?: string;
}

/**
 * Section, total price, and availability. More than eight sections start
 * collapsed behind "View all sections".
 */
export function EventDetailSections({
  sections,
  currencyCode,
  seatsHref,
}: EventDetailSectionsProps) {
  const [expanded, setExpanded] = useState(false);

  if (sections.length === 0) {
    return null;
  }

  const hasMore = sections.length > VISIBLE_SECTION_LIMIT;
  const visibleSections = expanded ? sections : sections.slice(0, VISIBLE_SECTION_LIMIT);

  return (
    <section data-slot="event-detail-sections" aria-labelledby="event-detail-sections-heading">
      <h2 id="event-detail-sections-heading" className="type-title-1">
        Sections and prices
      </h2>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">Sections, total prices, and availability</caption>
          <thead>
            <tr className="border-ash border-y">
              <th scope="col" className="type-caption text-slate py-2 font-medium">
                Section
              </th>
              <th scope="col" className="type-caption text-slate py-2 pr-3 text-right font-medium">
                Price
              </th>
              <th scope="col" className="type-caption text-slate py-2 font-medium">
                Availability
              </th>
              <th scope="col" className="hidden py-2 text-right md:table-cell">
                <span className="sr-only">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visibleSections.map((section) => {
              const action = sectionAction(section);

              return (
                <tr key={section.id} className="border-ash h-14 border-b align-middle">
                  <th scope="row" className="type-small text-brand-ink pr-3 font-normal">
                    {section.name}
                  </th>
                  <td className="type-small text-brand-ink tabular pr-3 text-right whitespace-nowrap">
                    {section.priceMinor === undefined
                      ? "—"
                      : formatPrice(section.priceMinor, currencyCode)}
                  </td>
                  <td className="pr-3">
                    <SectionAvailability section={section} />
                  </td>
                  <td className="hidden text-right md:table-cell">
                    {seatsHref && !action.disabled ? (
                      <Button asChild variant="tertiary" size="sm">
                        <Link href={seatsHref}>{action.label}</Link>
                      </Button>
                    ) : (
                      <Button type="button" variant="tertiary" size="sm" disabled={action.disabled}>
                        {action.label}
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          {hasMore ? (
            <Button
              type="button"
              variant="tertiary"
              size="sm"
              onClick={() => setExpanded((current) => !current)}
            >
              {expanded ? "Show fewer sections" : "View all sections"}
            </Button>
          ) : null}
        </div>
        {seatsHref ? (
          <Button asChild variant="tertiary" size="sm">
            <Link href={seatsHref}>View map</Link>
          </Button>
        ) : (
          <Button type="button" variant="tertiary" size="sm">
            View map
          </Button>
        )}
      </div>

      <p className="type-small text-slate border-ash mt-6 max-w-[68ch] border-t pt-3">
        Face value, service fee, and facility fee are itemized in checkout. The price shown here is
        the total.
      </p>
    </section>
  );
}
