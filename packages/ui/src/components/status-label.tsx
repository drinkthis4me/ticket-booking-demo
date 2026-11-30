import * as React from "react";
import { cva } from "class-variance-authority";
import type { EventLifecycleDto, TicketAvailabilityDto } from "@ticket-booking/types";
import { cn } from "cn";

type StatusLabelVariant = EventLifecycleDto | TicketAvailabilityDto;

const statusLabelVariants = cva("type-caption", {
  variants: {
    variant: {
      upcoming: "text-brand-ink",
      ongoing: "text-brand-ink",
      ended: "text-slate",
      cancelled: "text-slate",
      postponed: "text-slate",
      not_available: "text-brand-ink",
      available: "text-slate",
      low: "text-signal",
      sold_out: "text-slate",
      temporarily_unavailable: "text-slate",
    },
  },
});

type StatusLabelProps = Omit<React.ComponentProps<"span">, "children"> & {
  variant: StatusLabelVariant;
  children: React.ReactNode;
};

/** Text-first DTO status label. No pill, dot, border, background, or glyph. */
function StatusLabel({ className, variant, ...props }: StatusLabelProps) {
  return (
    <span
      data-slot="status-label"
      data-variant={variant}
      className={cn(statusLabelVariants({ variant }), className)}
      {...props}
    />
  );
}

export { StatusLabel, statusLabelVariants };
export type { StatusLabelVariant };
