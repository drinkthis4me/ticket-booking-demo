import Link from "next/link";

import { browseHref, routes } from "@/lib/routes";
import { navLinkClassName } from "@/lib/styles";

import { AccountMenu } from "./account-menu";
import { CompactHeader } from "./compact-header";
import { SearchDialog } from "./dialog-search";
import { Wordmark } from "./wordmark";

const navigation = [
  { label: "Events", href: browseHref() },
  { label: "Venues", href: routes.venues },
  { label: "My tickets", href: routes.tickets },
];

/**
 * Sticky opaque paper header: 56px compact, 64px from `md`. Full navigation
 * starts at `md`; the search launcher is present at every width and opens one
 * dialog. Compact navigation and account controls live in the menu sheet.
 */
export function SiteHeader() {
  return (
    <header className="border-ash bg-paper sticky top-0 z-20 h-14 border-b md:h-16">
      <div className="page-container flex h-full items-center justify-between gap-6">
        <Wordmark />

        <div className="flex items-center gap-4 md:gap-6">
          <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
            {navigation.map((item) => (
              <Link key={item.label} href={item.href} className={navLinkClassName}>
                {item.label}
              </Link>
            ))}
          </nav>

          <CompactHeader />
          <SearchDialog />

          <div className="hidden md:block">
            <AccountMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
