import { useState, type SubmitEvent } from "react";
import { Button } from "@ticket-booking/ui/components/button";
import { Input } from "@ticket-booking/ui/components/input";
import { Label } from "@ticket-booking/ui/components/field";

interface SearchFieldProps {
  initialValue?: string;
  onSearch: (value: string) => void;
}

export function SearchField({ initialValue = "", onSearch }: SearchFieldProps) {
  const [value, setValue] = useState(initialValue);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(value.trim());
  }

  return (
    <form data-slot="search-field" onSubmit={handleSubmit}>
      <Label htmlFor="browse-search">Search events, artists, venues</Label>
      <div className="flex gap-2">
        <Input
          id="browse-search"
          name="search"
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="min-w-0 flex-1"
        />
        <Button type="submit" size="lg">
          Search
        </Button>
      </div>
    </form>
  );
}
