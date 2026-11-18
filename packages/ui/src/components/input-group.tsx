"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { Button } from "@ticket-booking/ui/components/button";
import { Input } from "@ticket-booking/ui/components/input";
import { Textarea } from "@ticket-booking/ui/components/textarea";

/**
 * Square bordered shell for an input plus addons. The shell owns the border,
 * focus ring, invalid fill, and disabled fill so the control inside stays
 * borderless.
 *
 * Browse search keeps its field and Search button separate (DESIGN.md §10.4);
 * use this for other addon patterns such as prefixes, icons, and inline actions.
 */
function InputGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-group"
      className={cn(
        "group/input-group relative flex h-12 w-full min-w-0 items-center border border-line-strong bg-white",
        "focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring",
        "has-[textarea]:h-auto",
        "has-[input[aria-invalid=true]]:border-signal has-[input[aria-invalid=true]]:bg-red-wash",
        "has-[textarea[aria-invalid=true]]:border-signal has-[textarea[aria-invalid=true]]:bg-red-wash",
        "has-[input:disabled]:border-ash has-[input:disabled]:bg-concrete",
        "has-[textarea:disabled]:border-ash has-[textarea:disabled]:bg-concrete",
        className,
      )}
      {...props}
    />
  );
}

const inputGroupAddonVariants = cva(
  "flex items-center justify-center gap-1 text-slate select-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      align: {
        "inline-start": "order-first pl-3",
        "inline-end": "order-last pr-3",
        "block-start": "order-first w-full justify-start border-b border-ash px-3 py-2",
        "block-end": "order-last w-full justify-start border-t border-ash px-3 py-2",
      },
    },
    defaultVariants: {
      align: "inline-start",
    },
  },
);

function InputGroupAddon({
  className,
  align = "inline-start",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof inputGroupAddonVariants>) {
  return (
    <div
      data-slot="input-group-addon"
      data-align={align}
      className={cn(inputGroupAddonVariants({ align }), className)}
      {...props}
    />
  );
}

const inputGroupButtonVariants = cva("no-underline", {
  variants: {
    size: {
      xs: "h-8 px-2 text-xs",
      sm: "h-9 px-3 text-sm",
      "icon-xs": "size-8 px-0",
      "icon-sm": "size-9 px-0",
    },
  },
  defaultVariants: {
    size: "xs",
  },
});

function InputGroupButton({
  className,
  type = "button",
  size = "xs",
  variant = "tertiary",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "size"> &
  VariantProps<typeof inputGroupButtonVariants>) {
  return (
    <Button
      type={type}
      variant={variant}
      size="sm"
      className={cn(inputGroupButtonVariants({ size }), className)}
      {...props}
    />
  );
}

function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "type-small flex items-center [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

function InputGroupInput({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <Input
      data-slot="input-group-control"
      className={cn(
        "h-12 min-w-0 flex-1 border-0 bg-transparent px-3 focus-visible:outline-none aria-invalid:bg-transparent disabled:bg-transparent",
        className,
      )}
      {...props}
    />
  );
}

function InputGroupTextarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <Textarea
      data-slot="input-group-control"
      className={cn(
        "min-h-24 min-w-0 flex-1 resize-none border-0 bg-transparent px-3 py-2.5 focus-visible:outline-none aria-invalid:bg-transparent disabled:bg-transparent",
        className,
      )}
      {...props}
    />
  );
}

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
};
