import { useState } from "react";
import { Button } from "@ticket-booking/ui/components/button";
import { Calendar } from "@ticket-booking/ui/components/calendar";
import { Label } from "@ticket-booking/ui/components/field";
import { Input } from "@ticket-booking/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@ticket-booking/ui/components/popover";
import {
  calendarDayToIso,
  dateTimeLocalToIso,
  formatDateRangeLabel,
  isoToDateTimeLocal,
  isValidDateRange,
  presetDateRange,
  type BrowseDateRange,
} from "@/lib/date/date-range";
import { DATE_PRESETS, type DatePreset } from "../lib/constants";
import { ChevronDownIcon } from "lucide-react";

/** Structural subset of react-day-picker's range value. */
type CalendarRange = {
  from: Date | undefined;
  to?: Date;
};

interface DateRangeProps {
  value: BrowseDateRange;
  onChange: (value: BrowseDateRange) => void;
  labelId: string;
}

const DEFAULT_CALENDAR_MONTH = new Date();

function calendarSelection(value: BrowseDateRange): CalendarRange | undefined {
  if (!value.starts_after && !value.starts_before) return undefined;

  const from = value.starts_after ? new Date(value.starts_after) : undefined;
  const to = value.starts_before ? new Date(value.starts_before) : undefined;

  if ((from && Number.isNaN(from.getTime())) || (to && Number.isNaN(to.getTime()))) {
    return undefined;
  }

  return from || to ? { from, to } : undefined;
}

/**
 * Remount the editor when the applied URL value changes. This keeps the draft
 * state in sync without an effect that writes state during commit.
 */
export function DateRange(props: DateRangeProps) {
  const valueKey = `${props.value.starts_after ?? ""}|${props.value.starts_before ?? ""}`;

  return <DateRangeEditor key={valueKey} {...props} />;
}

function DateRangeEditor({ value, onChange, labelId }: DateRangeProps) {
  const [open, setOpen] = useState(false);
  const [startInput, setStartInput] = useState(() => isoToDateTimeLocal(value.starts_after));
  const [endInput, setEndInput] = useState(() => isoToDateTimeLocal(value.starts_before));
  const [selected, setSelected] = useState<CalendarRange | undefined>(() =>
    calendarSelection(value),
  );
  const [customEdited, setCustomEdited] = useState(false);
  const [error, setError] = useState<string | undefined>();

  function apply() {
    const customStart = customEdited ? dateTimeLocalToIso(startInput) : undefined;
    const customEnd = customEdited ? dateTimeLocalToIso(endInput) : undefined;
    const next: BrowseDateRange = {
      starts_after: customStart ?? (selected?.from ? calendarDayToIso(selected.from) : undefined),
      starts_before: customEnd ?? (selected?.to ? calendarDayToIso(selected.to, true) : undefined),
    };

    if (!isValidDateRange(next)) {
      setError("End date must be after start date.");
      return;
    }

    setError(undefined);
    setOpen(false);
    onChange(next);
  }

  function applyPreset(preset: DatePreset | "any") {
    setError(undefined);

    if (preset === "any") {
      setOpen(false);
      onChange({});
      return;
    }

    setOpen(false);
    onChange(presetDateRange(preset));
  }

  const summary = formatDateRangeLabel(value);

  return (
    <div data-slot="date-range" className="flex flex-col">
      <Label id={labelId}>Date</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="secondary"
            aria-labelledby={labelId}
            className="h-12 w-full justify-between"
          >
            <span className="truncate">{summary}</span>
            <ChevronDownIcon className="text-brand-ink size-4 shrink-0" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto max-w-[calc(100vw-2rem)]">
          <div aria-label="Date presets" className="border-ash flex flex-wrap gap-2 border-b pb-3">
            {DATE_PRESETS.map((preset) => (
              <Button
                key={preset.value}
                type="button"
                variant="tertiary"
                size="sm"
                onClick={() => applyPreset(preset.value)}
              >
                {preset.label}
              </Button>
            ))}
          </div>

          <div className="flex items-center justify-center">
            <Calendar
              mode="range"
              selected={selected}
              onSelect={(range) => {
                setSelected(range);
                setCustomEdited(false);
              }}
              defaultMonth={selected?.from ?? DEFAULT_CALENDAR_MONTH}
              numberOfMonths={2}
            />
          </div>

          <div className="border-ash grid gap-3 border-t pt-3 sm:grid-cols-2">
            <div>
              <Label htmlFor={`${labelId}-start`}>From</Label>
              <Input
                id={`${labelId}-start`}
                type="datetime-local"
                value={startInput}
                onChange={(event) => {
                  setStartInput(event.target.value);
                  setCustomEdited(true);
                }}
              />
            </div>
            <div>
              <Label htmlFor={`${labelId}-end`}>To</Label>
              <Input
                id={`${labelId}-end`}
                type="datetime-local"
                value={endInput}
                onChange={(event) => {
                  setEndInput(event.target.value);
                  setCustomEdited(true);
                }}
              />
            </div>
          </div>

          {error ? (
            <p className="type-caption text-signal mt-2" role="alert">
              {error}
            </p>
          ) : null}

          <Button type="button" className="mt-3 w-full" onClick={apply}>
            Apply dates
          </Button>
        </PopoverContent>
      </Popover>
    </div>
  );
}
