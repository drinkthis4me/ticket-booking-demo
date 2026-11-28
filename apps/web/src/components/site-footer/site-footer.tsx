import Link from "next/link";

import { categoryHref, routes, venueHref } from "@/lib/routes";

import { NewsletterForm } from "./newsletter-form";
import { Wordmark } from "../site-header/wordmark";

const footerGroups = [
  {
    title: "Events",
    links: [
      { label: "All events", href: routes.events },
      { label: "Concerts", href: categoryHref("concerts") },
      { label: "Comedy", href: categoryHref("comedy") },
      { label: "Theater", href: categoryHref("theater") },
      { label: "Sports", href: categoryHref("sports") },
      { label: "Festivals", href: categoryHref("festivals") },
    ],
  },
  {
    title: "Venues",
    links: [
      { label: "All venues", href: routes.venues },
      { label: "Meridian Theatre", href: venueHref("meridian-theatre") },
      { label: "Pier 14 Ballroom", href: venueHref("pier-14-ballroom") },
      { label: "Atlas Room", href: venueHref("atlas-room") },
      { label: "Foundry Arena", href: venueHref("foundry-arena") },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Contact", href: routes.support },
      { label: "Accessibility", href: routes.accessibility },
      { label: "Terms", href: routes.terms },
      { label: "Privacy", href: routes.privacy },
    ],
  },
  {
    title: "LiveTickets",
    links: [
      { label: "About", href: routes.about },
      { label: "Careers", href: routes.careers },
      { label: "Press", href: routes.press },
      { label: "Sign in", href: routes.signIn },
    ],
  },
] as const;

const footerLinkClassName =
  "type-small text-mist no-underline hover:text-paper hover:underline hover:decoration-1 hover:underline-offset-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper";

/** Ink surface: four link groups, the newsletter field, and the legal line. */
export function SiteFooter() {
  return (
    <footer className="bg-brand-ink text-paper">
      <div className="page-container py-12 md:py-16">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
          <Wordmark inverse />
          <NewsletterForm />
        </div>

        <div className="grid-12 mt-12 gap-y-8">
          {footerGroups.map((group) => (
            <div key={group.title} className="col-span-4 md:col-span-4 lg:col-span-3">
              <h2 className="type-caption text-mist">{group.title}</h2>
              <ul className="mt-4 flex flex-col gap-2">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className={footerLinkClassName}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="type-caption border-mist/30 text-mist mt-12 border-t pt-6">
          © 2026 LiveTickets. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
