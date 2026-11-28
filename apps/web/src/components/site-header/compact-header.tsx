"use client";

import { useState } from "react";
import Link from "next/link";
import { MenuIcon } from "lucide-react";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@ticket-booking/ui/components/sheet";

import { useSignOut } from "@/features/auth/hooks/use-sign-out";
import { useAuthStore } from "@/providers/auth-store-provider";
import { browseHref, routes } from "@/lib/routes";
import { Button } from "@ticket-booking/ui/components/button";

const navigation = [
  { label: "Events", href: browseHref() },
  { label: "Venues", href: routes.venues },
  { label: "My tickets", href: routes.tickets },
];

/**
 * Compact navigation and account controls. Search lives in HeaderSearch so
 * there is one search sheet at every breakpoint.
 */
export function CompactHeader() {
  const user = useAuthStore((state) => state.user);
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);

  function handleSignOut() {
    setOpen(false);
    void signOut();
  }

  return (
    <div className="flex items-center md:hidden">
      <Sheet
        open={open}
        onOpenChange={(next) => {
          if (!next) setOpen(false);
        }}
      >
        <SheetTrigger asChild>
          <Button
            type="button"
            variant="tertiary"
            size="md"
            aria-label="Menu"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className="hover:bg-concrete focus-visible:outline-brand-ink h-11 w-11 p-0 focus-visible:outline-2"
          >
            <MenuIcon className="size-5" aria-hidden="true" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>Menu</SheetTitle>
            <SheetDescription>Choose where to go.</SheetDescription>
          </SheetHeader>
          <nav aria-label="Compact" className="mt-6 flex flex-col gap-4">
            {navigation.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setOpen(false)}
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
                onClick={() => setOpen(false)}
                className="type-title-2 text-brand-ink focus-visible:outline-brand-ink underline-offset-[3px] hover:underline focus-visible:outline-2"
              >
                Sign in
              </Link>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
