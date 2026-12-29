import Link from "next/link";
import { routes } from "@/lib/routes";

export default function CheckoutNotFound() {
  return (
    <main className="bg-paper min-h-screen">
      <div className="page-container py-12">
        <p className="type-caption text-slate tabular">404</p>
        <div className="border-ash mt-4 border-t pt-8">
          <h1 className="type-display-2 text-brand-ink">This checkout isn’t here.</h1>
          <p className="type-body text-slate mt-4 max-w-[52ch]">
            The hold may have expired, been released, or the link may be out of date.
          </p>
          <Link
            href={routes.events}
            className="type-small text-brand-ink mt-8 inline-block underline underline-offset-[3px]"
          >
            Browse events
          </Link>
        </div>
      </div>
    </main>
  );
}
