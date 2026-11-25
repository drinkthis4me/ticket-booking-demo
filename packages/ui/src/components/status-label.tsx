import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const statusLabelVariants = cva("type-caption", {
  variants: {
    variant: {
      available: "text-slate",
      low: "text-signal",
      "sold-out": "text-slate",
      upcoming: "text-brand-ink",
      "on-sale": "text-brand-ink",
      ended: "text-slate",
      cancelled: "text-slate",
    },
  },
  defaultVariants: {
    variant: "available",
  },
});

/** Text-first availability label. No pill, dot, or background. */
function StatusLabel({
  className,
  variant = "available",
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof statusLabelVariants>) {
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
