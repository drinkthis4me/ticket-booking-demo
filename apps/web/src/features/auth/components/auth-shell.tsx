import type { ReactNode } from "react";
import Link from "next/link";

import { routes } from "@/lib/routes";
import { textLinkClassName } from "@/lib/styles";

type AuthShellProps = {
  title: string;
  intro: string;
  aside: string;
  children: ReactNode;
};

/**
 * Sign-in, sign-up, and forgot-password share one composition: a 5-column
 * form flush left and one short line in the right margin, divided by a single
 * hairline. No card, no centered panel, no marketing column.
 *
 * The margin note is set at display size with a short 2px ink rule, borrowing
 * the ticket stub's top-rule signature without spending signal red on decor.
 */
export function AuthShell({ title, intro, aside, children }: AuthShellProps) {
  return (
    <section className="page-container pt-8 pb-16 md:pt-12 md:pb-24">
      <div className="grid-12 gap-y-8">
        <div className="col-span-4 md:col-span-4 lg:col-span-5">
          <h1 className="type-display-2">{title}</h1>
          <p className="type-body text-slate mt-4 max-w-[52ch]">{intro}</p>
          <div className="mt-8 max-w-md">{children}</div>
        </div>

        <aside className="border-ash col-span-4 border-t pt-6 md:col-span-4 md:border-t-0 md:border-l md:pt-0 md:pl-6 lg:col-span-5 lg:col-start-8">
          <div className="flex h-full flex-col gap-8">
            <div>
              <p className="type-display-3 text-brand-ink max-w-[20ch]">{aside}</p>
            </div>

            <p className="type-small text-slate mt-auto">
              Need help?{" "}
              <Link href={routes.support} className={textLinkClassName}>
                Contact support
              </Link>
              .
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
