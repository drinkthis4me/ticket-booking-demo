import * as React from "react";
import { cn } from "cn";

/** Vertical field composition: label above, control, then hint or error below. */
function Field({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="field" className={cn("flex flex-col", className)} {...props} />;
}

/** Always-visible form label: 12/500 ink, 8px above the control. */
function Label({ className, htmlFor, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      htmlFor={htmlFor}
      className={cn("type-caption mb-2 text-brand-ink", className)}
      {...props}
    />
  );
}

/** Helper or error text: 12px, slate for hints, signal ink for errors. */
function FieldMessage({
  className,
  variant = "hint",
  ...props
}: React.ComponentProps<"p"> & { variant?: "hint" | "error" }) {
  return (
    <p
      data-slot="field-message"
      data-variant={variant}
      className={cn(
        "type-caption mt-1",
        variant === "error" ? "text-signal" : "text-slate",
        className,
      )}
      {...props}
    />
  );
}

export { Field, Label, FieldMessage };
