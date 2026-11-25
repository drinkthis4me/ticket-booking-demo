"use client";

import { Button } from "@ticket-booking/ui/components/button";

type HomeErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

/** Last-resort safety net for unexpected errors in the home segment. */
export default function HomeError({ retry }: HomeErrorProps) {
  return (
    <div className="page-container py-16" data-slot="home-error">
      <p className="type-display-3">We couldn&rsquo;t load this page.</p>
      <p className="type-small text-slate mt-2 max-w-[52ch]">
        Something unexpected happened. Please try again.
      </p>
      <div className="mt-6">
        <Button onClick={() => retry()}>Try again</Button>
      </div>
    </div>
  );
}
