import * as React from "react";
import { cn } from "cn";

/** Multi-line text control with a 96px minimum height and an inset ink focus ring. */
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "field-sizing-content min-h-24 w-full border border-line-strong bg-white px-3 py-2.5 text-base text-brand-ink",
        "placeholder:text-slate",
        "outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        "aria-invalid:border-signal aria-invalid:bg-red-wash",
        "disabled:cursor-not-allowed disabled:border-ash disabled:bg-concrete disabled:text-slate",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
