import * as React from "react";
import { cn } from "cn";
import { Field, FieldMessage, Label } from "@ticket-booking/ui/components/field";

/** 48px text input with a 1px line-strong border and an inset ink focus ring. */
function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn(
        "h-12 w-full border border-line-strong bg-white px-3 text-base text-brand-ink",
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

/** Input plus visible label, optional hint, and linked error message. */
function InputField({
  id,
  label,
  hint,
  error,
  className,
  inputClassName,
  required,
  ...props
}: React.ComponentProps<"input"> & {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  inputClassName?: string;
}) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;
  const messageVariant = error ? "error" : "hint";

  return (
    <Field className={className}>
      <Label htmlFor={inputId}>{label}</Label>
      <Input
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={inputClassName}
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

export { Input, InputField };
