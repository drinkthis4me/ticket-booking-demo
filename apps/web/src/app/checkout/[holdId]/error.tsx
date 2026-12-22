"use client";

import { useEffect } from "react";
import { Button } from "@ticket-booking/ui/components/button";

export default function CheckoutError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="bg-paper min-h-screen">
      <div className="page-container py-12">
        <div className="border-ash border-t pt-4">
          <div className="flex items-baseline justify-between gap-4">
            <p className="type-caption text-slate tabular">500</p>
            <p className="type-caption text-signal">Something went wrong</p>
          </div>
        </div>
        <h1 className="type-display-2 text-brand-ink mt-8">We couldn’t load this checkout.</h1>
        <p className="type-body text-slate mt-4 max-w-[52ch]">Try again.</p>
        <div className="mt-8">
          <Button type="button" onClick={reset}>
            Try again
          </Button>
        </div>
      </div>
    </main>
  );
}
