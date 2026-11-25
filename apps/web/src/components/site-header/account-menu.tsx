"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ticket-booking/ui/components/dropdown-menu";

import { useSignOut } from "@/features/auth/hooks/use-sign-out";
import { useAuthStore } from "@/providers/auth-store-provider";
import { routes } from "@/lib/routes";
import { navLinkClassName } from "@/lib/styles";

/**
 * Wide-header account control.
 * For signed-out user, it is the plain sign-in link;
 * For signed-in user, it is a bordered menu with the email, My tickets, and Sign out.
 */
export function AccountMenu() {
  const user = useAuthStore((state) => state.user);
  const signOut = useSignOut();

  if (!user) {
    return (
      <Link href={routes.signIn} className={navLinkClassName}>
        Sign in
      </Link>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={`${navLinkClassName} group inline-flex h-10 items-center gap-1`}
        >
          Account
          <ChevronDown
            className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180"
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-2">
        <DropdownMenuLabel className="type-caption text-slate px-2 py-2 break-all">
          {user.email}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-ash" />
        <DropdownMenuItem asChild className="type-small px-2 py-2">
          <Link href={routes.tickets}>My tickets</Link>
        </DropdownMenuItem>
        <DropdownMenuItem className="type-small px-2 py-2" onSelect={() => void signOut()}>
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
