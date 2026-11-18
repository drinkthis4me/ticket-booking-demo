import * as React from "react";
import { cn } from "cn";
import { ChevronDown } from "lucide-react";
import { Field, FieldMessage, Label } from "@ticket-booking/ui/components/field";

/** Native select with a 16px chevron, 1px line-strong border, and inset ink focus ring. */
function Select({
  className,
  selectSize = "md",
  ...props
}: React.ComponentProps<"select"> & {
  selectSize?: "sm" | "md";
}) {
  return (
    <div data-slot="select" className="relative w-full">
      <select
        data-slot="select-control"
        data-size={selectSize}
        className={cn(
          "w-full appearance-none border border-line-strong bg-white pr-10 pl-3 text-base text-brand-ink",
          selectSize === "sm" ? "h-10" : "h-12",
          "outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          "aria-invalid:border-signal aria-invalid:bg-red-wash",
          "disabled:cursor-not-allowed disabled:border-ash disabled:bg-concrete disabled:text-slate",
          className,
        )}
        {...props}
      />
      <ChevronDown
        aria-hidden="true"
        className="text-brand-ink pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
      />
    </div>
  );
}

/** Select plus visible label, optional hint, and linked error message. */
function SelectField({
  id,
  label,
  hint,
  error,
  className,
  selectClassName,
  required,
  ...props
}: React.ComponentProps<"select"> & {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  selectClassName?: string;
}) {
  const generatedId = React.useId();
  const selectId = id ?? generatedId;
  const messageId = `${selectId}-message`;
  const message = error ?? hint;
  const messageVariant = error ? "error" : "hint";

  return (
    <Field className={className}>
      <Label htmlFor={selectId}>{label}</Label>
      <Select
        id={selectId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={selectClassName}
        {...props}
      />
      {message ? (
        <FieldMessage id={messageId} variant={messageVariant}>
          {message}
        </FieldMessage>
      ) : null}
    </Field>
  );
}

export { Select, SelectField };
