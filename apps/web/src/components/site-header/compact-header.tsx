"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, Search } from "lucide-react";
import { Button } from "@ticket-booking/ui/components/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@ticket-booking/ui/components/sheet";

import { useSignOut } from "@/features/auth/hooks/use-sign-out";
import { useAuthStore } from "@/providers/auth-store-provider";
import { browseHref, routes } from "@/lib/routes";

type Mode = "menu" | "search";

const navigation = [
  { label: "Events", href: browseHref() },
  { label: "Venues", href: routes.venues },
  { label: "My tickets", href: routes.tickets },
];

const triggerClassName =
  "inline-flex h-11 w-11 items-center justify-center text-brand-ink hover:bg-concrete focus-visible:outline-2 focus-visible:outline-brand-ink";

/**
 * The only header client island. Two 44px icon buttons open one edge sheet
 * with either the navigation list or the focused search form.
 */
export function CompactHeader() {
  const user = useAuthStore((state) => state.user);
  const signOut = useSignOut();
  const [mode, setMode] = useState<Mode | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (mode === "search") {
      searchRef.current?.focus();
    }
  }, [mode]);

  function handleSignOut() {
    setMode(null);
    void signOut();
  }

  return (
    <div className="flex items-center gap-1 md:hidden">
      <button
        type="button"
        aria-label="Menu"
        aria-haspopup="dialog"
        aria-expanded={mode === "menu"}
        onClick={(event) => {
          lastTriggerRef.current = event.currentTarget;
          setMode("menu");
        }}
        className={triggerClassName}
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Search events"
        aria-haspopup="dialog"
        aria-expanded={mode === "search"}
        onClick={(event) => {
          lastTriggerRef.current = event.currentTarget;
          setMode("search");
        }}
        className={triggerClassName}
      >
        <Search className="size-5" aria-hidden="true" />
      </button>

      <Sheet
        open={mode !== null}
        onOpenChange={(next) => {
          if (!next) {
            setMode(null);
          }
        }}
      >
        <SheetContent
          side="right"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            lastTriggerRef.current?.focus();
          }}
        >
          {mode === "menu" ? (
            <>
              <SheetHeader>
                <SheetTitle>Menu</SheetTitle>
                <SheetDescription>Choose where to go.</SheetDescription>
              </SheetHeader>
              <nav aria-label="Compact" className="mt-6 flex flex-col gap-4">
                {navigation.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMode(null)}
                    className="type-title-2 text-brand-ink focus-visible:outline-brand-ink underline-offset-[3px] hover:underline focus-visible:outline-2"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <div className="border-ash mt-6 border-t pt-4">
                {user ? (
                  <>
                    <p className="type-caption text-slate break-all">{user.email}</p>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="type-title-2 text-brand-ink focus-visible:outline-brand-ink mt-3 block text-left underline-offset-[3px] hover:underline focus-visible:outline-2"
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  <Link
                    href={routes.signIn}
                    onClick={() => setMode(null)}
                    className="type-title-2 text-brand-ink focus-visible:outline-brand-ink underline-offset-[3px] hover:underline focus-visible:outline-2"
                  >
                    Sign in
                  </Link>
                )}
              </div>
            </>
          ) : (
            <>
              <SheetHeader>
                <SheetTitle>Search events</SheetTitle>
                <SheetDescription>Search the events catalog.</SheetDescription>
              </SheetHeader>
              <search className="mt-6">
                <form action={routes.search} method="get">
                  <label
                    htmlFor="compact-search"
                    className="type-caption text-brand-ink mb-2 block"
                  >
                    Search events, artists, venues
                  </label>
                  <input
                    ref={searchRef}
                    id="compact-search"
                    name="q"
                    type="search"
                    autoComplete="off"
                    className="border-line-strong text-brand-ink placeholder:text-slate focus-visible:outline-brand-ink h-12 w-full border bg-white px-3 text-base focus-visible:outline-2 focus-visible:-outline-offset-2"
                  />
                  <div className="mt-4 flex items-center gap-4">
                    <Button type="submit" size="lg">
                      Search
                    </Button>
                    <button
                      type="button"
                      onClick={() => setMode(null)}
                      className="type-small text-brand-ink focus-visible:outline-brand-ink underline decoration-1 underline-offset-[3px] hover:decoration-2 focus-visible:outline-2"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </search>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
