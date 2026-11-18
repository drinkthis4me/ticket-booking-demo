import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { Slot } from "radix-ui";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 border font-medium whitespace-nowrap transition-colors duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)] select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:border-ash disabled:bg-concrete disabled:text-slate disabled:no-underline [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary:
          "border-transparent bg-brand-ink text-paper hover:bg-ink-hover active:bg-ink-active",
        secondary: "border-brand-ink bg-paper text-brand-ink hover:bg-concrete active:bg-ash",
        tertiary:
          "border-transparent bg-transparent text-brand-ink underline decoration-1 underline-offset-[3px] hover:decoration-2 active:text-ink-active",
        destructive: "border-signal bg-paper text-signal hover:bg-red-wash active:border-brand-ink",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-6 text-base",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

function Button({
  className,
  variant = "primary",
  size = "md",
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Keeps the control disabled and announces a pending action without changing its width. */
    loading?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-loading={loading || undefined}
      {...props}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={cn(buttonVariants({ variant, size, className }))}
    >
      {children}
    </Comp>
  );
}

export { Button, buttonVariants };
