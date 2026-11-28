"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "lucide-react";
import { Button } from "@ticket-booking/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ticket-booking/ui/components/dialog";
import { Label } from "@ticket-booking/ui/components/field";
import { Input } from "@ticket-booking/ui/components/input";

import { searchHref } from "@/lib/routes";

/**
 * The header's only search affordance. Below `lg` it is a 44px icon button;
 * from `lg` the same control carries a visible label. One dialog serves every
 * breakpoint: full screen below `md`, a 560px panel from `md`.
 */
export function SearchDialog() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push(searchHref(value));
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          size="md"
          aria-label="Search events"
          className="focus-visible:outline-brand-ink h-11 w-11 p-0 lg:h-10 lg:w-auto lg:px-4"
        >
          <SearchIcon className="size-5" aria-hidden="true" />
          <span className="hidden lg:inline">Search</span>
        </Button>
      </DialogTrigger>

      <DialogContent
        className="md:border-brand-ink top-0 left-0 h-full w-full max-w-none translate-x-0 translate-y-0 border-0 md:h-auto md:w-[calc(100%-2rem)] md:max-w-140 md:border"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          inputRef.current?.focus();
        }}
      >
        <DialogTitle>Search events</DialogTitle>
        <DialogDescription className="text-xs">
          Search events, artists, and venues.
        </DialogDescription>

        <form onSubmit={handleSubmit} className="mt-6">
          <Label htmlFor="header-search">Search events, artists, venues</Label>
          <Input
            ref={inputRef}
            id="header-search"
            name="search"
            type="search"
            autoComplete="off"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="mt-2"
          />

          <div className="mt-4 flex items-center gap-4">
            <DialogClose asChild type="submit">
              <Button type="submit" size="lg">
                Search
              </Button>
            </DialogClose>
            <DialogClose asChild>
              <button
                type="button"
                className="type-small text-brand-ink focus-visible:outline-brand-ink underline decoration-1 underline-offset-[3px] hover:decoration-2 focus-visible:outline-2"
              >
                Cancel
              </button>
            </DialogClose>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
