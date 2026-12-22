"use client";

import { Button } from "@ticket-booking/ui/components/button";

interface CheckoutStatusProps {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: "neutral" | "error";
}

export function CheckoutStatus({
  title,
  message,
  actionLabel,
  onAction,
  tone = "neutral",
}: CheckoutStatusProps) {
  return (
    <div
      className={`border p-4 ${tone === "error" ? "border-signal bg-red-wash" : "border-brand-ink bg-white"}`}
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
    >
      <p
        className={`type-small font-medium ${tone === "error" ? "text-signal" : "text-brand-ink"}`}
      >
        {title}
      </p>
      <p className="type-small text-brand-ink mt-2">{message}</p>
      {actionLabel && onAction && (
        <div className="mt-4">
          <Button type="button" variant="secondary" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
