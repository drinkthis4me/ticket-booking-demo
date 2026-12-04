import { useState } from "react";
import type { CategorySlug, CityFilterOption } from "@ticket-booking/types";
import { Button } from "@ticket-booking/ui/components/button";
import { Label } from "@ticket-booking/ui/components/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ticket-booking/ui/components/select";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@ticket-booking/ui/components/sheet";

import type { BrowseQuery } from "../lib/browse-query";
import { BROWSE_CATEGORIES } from "../lib/constants";
import { clearBrowseFilters, type BrowseQueryChanges } from "../lib/browse-url";
import type { BrowseDateRange } from "@/lib/date/date-range";
import { DateRange } from "./date-range";

interface FilterDraft {
  category?: CategorySlug;
  city?: string;
  date: BrowseDateRange;
}

function draftFromQuery(query: BrowseQuery): FilterDraft {
  return {
    category: query.category,
    city: query.city,
    date: {
      starts_after: query.starts_after,
      starts_before: query.starts_before,
    },
  };
}

function activeFilterCount(query: BrowseQuery): number {
  return [query.category, query.city, query.starts_after || query.starts_before].filter(Boolean)
    .length;
}

interface FilterFieldsProps {
  cities: ReadonlyArray<CityFilterOption>;
  draft: FilterDraft;
  idPrefix: string;
  onChange: (changes: FilterDraft) => void;
  onClear: () => void;
}

const ANY_FILTER_VALUE = "__any__";

function FilterFields({ cities, draft, idPrefix, onChange, onClear }: FilterFieldsProps) {
  return (
    <div className="space-y-6">
      <div>
        <Label htmlFor={`${idPrefix}-category`}>Category</Label>
        <Select
          value={draft.category ?? ANY_FILTER_VALUE}
          onValueChange={(value) =>
            onChange({
              ...draft,
              category: value === ANY_FILTER_VALUE ? undefined : (value as CategorySlug),
            })
          }
        >
          <SelectTrigger id={`${idPrefix}-category`}>
            <SelectValue placeholder="Any category" />
          </SelectTrigger>
          <SelectContent position="popper" className="z-41">
            <SelectGroup>
              <SelectItem value={ANY_FILTER_VALUE}>Any category</SelectItem>
              {BROWSE_CATEGORIES.map((category) => (
                <SelectItem key={category.value} value={category.value}>
                  {category.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor={`${idPrefix}-city`}>City</Label>
        <Select
          value={draft.city ?? ANY_FILTER_VALUE}
          onValueChange={(value) =>
            onChange({ ...draft, city: value === ANY_FILTER_VALUE ? undefined : value })
          }
        >
          <SelectTrigger id={`${idPrefix}-city`}>
            <SelectValue placeholder="Any city" />
          </SelectTrigger>
          <SelectContent position="popper" className="z-41">
            <SelectGroup>
              <SelectItem value={ANY_FILTER_VALUE}>Any city</SelectItem>
              {cities.map((city) => (
                <SelectItem key={city.value} value={city.value}>
                  {city.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <DateRange
        labelId={`${idPrefix}-date-label`}
        value={draft.date}
        onChange={(date) => onChange({ ...draft, date })}
      />

      <div className="flex items-center justify-end md:justify-start">
        <Button type="button" variant="tertiary" size="md" onClick={onClear}>
          Clear all
        </Button>
      </div>
    </div>
  );
}

interface EventFiltersProps {
  cities: ReadonlyArray<CityFilterOption>;
  query: BrowseQuery;
  onChange: (changes: BrowseQueryChanges) => void;
}

export function EventFilters({ cities, query, onChange }: EventFiltersProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<FilterDraft>(() => draftFromQuery(query));
  const filterCount = activeFilterCount(query);

  function changesFromDraft(next: FilterDraft): BrowseQueryChanges {
    return {
      category: next.category,
      city: next.city,
      starts_after: next.date.starts_after,
      starts_before: next.date.starts_before,
    };
  }

  return (
    <aside data-slot="event-filters" aria-label="Event filters">
      <div className="hidden md:block">
        <p className="type-title-2 mb-4">Filters</p>
        <FilterFields
          cities={cities}
          draft={draftFromQuery(query)}
          idPrefix="rail-filter"
          onChange={(next) => onChange(changesFromDraft(next))}
          onClear={() => onChange(clearBrowseFilters(query))}
        />
      </div>

      <div className="md:hidden">
        <Sheet
          open={sheetOpen}
          onOpenChange={(nextOpen) => {
            if (nextOpen) setDraft(draftFromQuery(query));
            setSheetOpen(nextOpen);
          }}
        >
          <SheetTrigger asChild>
            <Button type="button" variant="secondary" className="w-full justify-between">
              <span>Filters ({filterCount})</span>
              <span aria-hidden="true">▾</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="flex flex-col">
            <SheetHeader>
              <SheetTitle>Filters</SheetTitle>
            </SheetHeader>
            <div className="mt-6 flex-1 overflow-y-auto">
              <FilterFields
                cities={cities}
                draft={draft}
                idPrefix="sheet-filter"
                onChange={setDraft}
                onClear={() => setDraft({ date: {} })}
              />
            </div>
            <SheetFooter className="border-ash sticky bottom-0 border-t bg-white pt-4">
              <Button
                type="button"
                className="w-full"
                onClick={() => {
                  onChange(changesFromDraft(draft));
                  setSheetOpen(false);
                }}
              >
                Apply filters
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </aside>
  );
}
