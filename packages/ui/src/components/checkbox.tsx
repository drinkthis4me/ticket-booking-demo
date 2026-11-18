"use client";

import * as React from "react";
import { cn } from "cn";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { CheckIcon } from "lucide-react";
import { FieldMessage, Label } from "@ticket-booking/ui/components/field";

/** 16px square checkbox with an ink checked fill and a paper check mark. */
function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer size-4 shrink-0 border border-line-strong bg-white outline-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[state=checked]:border-brand-ink data-[state=checked]:bg-brand-ink data-[state=checked]:text-paper",
        "aria-invalid:border-signal",
        "disabled:cursor-not-allowed disabled:border-ash disabled:bg-concrete",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
        <CheckIcon aria-hidden="true" className="size-3" strokeWidth={2} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

/** Checkbox with a 44px row target, visible label, and optional hint or error. */
function CheckboxField({
  id,
  label,
  hint,
  error,
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root> & {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
}) {
  const generatedId = React.useId();
  const checkboxId = id ?? generatedId;
  const messageId = `${checkboxId}-message`;
  const message = error ?? hint;

  return (
    <div data-slot="checkbox-field" className={cn("flex flex-col", className)}>
      <div className="flex min-h-11 items-center gap-4">
        <Checkbox
          id={checkboxId}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          {...props}
        />
        <Label htmlFor={checkboxId} className="mb-0 text-sm font-normal">
          {label}
        </Label>
      </div>
      {message ? (
        <FieldMessage id={messageId} variant={error ? "error" : "hint"} className="pl-8">
          {message}
        </FieldMessage>
      ) : null}
    </div>
  );
}

export { Checkbox, CheckboxField };
