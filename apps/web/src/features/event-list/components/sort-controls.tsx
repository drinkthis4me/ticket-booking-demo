import { Label } from "@ticket-booking/ui/components/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ticket-booking/ui/components/select";
import { SORT_OPTIONS } from "../lib/constants";

interface SortControlsProps {
  value: string;
  onChange: (value: string) => void;
}

export function SortControls({ value, onChange }: SortControlsProps) {
  return (
    <div data-slot="sort-controls" className="w-full sm:w-48">
      <Label htmlFor="browse-sort">Sort</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id="browse-sort">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          <SelectGroup>
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}
