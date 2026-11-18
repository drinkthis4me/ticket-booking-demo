import * as React from "react";
import { cn } from "cn";

/**
 * Static loading placeholder: concrete fill, square corners, and no shimmer or
 * pulse. DESIGN.md §9 rules out skeleton shimmer.
 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("block bg-concrete", className)}
      {...props}
    />
  );
}

export { Skeleton };
