"use client";

import * as React from "react";
import { cn } from "cn";
import { Toast as ToastPrimitive } from "radix-ui";
import { XIcon } from "lucide-react";

function ToastProvider({ ...props }: React.ComponentProps<typeof ToastPrimitive.Provider>) {
  return <ToastPrimitive.Provider swipeDirection="right" {...props} />;
}

function ToastViewport({
  className,
  ...props
}: React.ComponentProps<typeof ToastPrimitive.Viewport>) {
  return (
    <ToastPrimitive.Viewport
      data-slot="toast-viewport"
      className={cn(
        "fixed bottom-0 left-0 z-50 flex w-full flex-col gap-2 p-4 outline-none md:max-w-sm",
        className,
      )}
      {...props}
    />
  );
}

/**
 * White surface with a 1px ink border. Success toasts are polite and
 * auto-dismiss at 6s; error toasts are assertive and persist.
 */
function Toast({
  className,
  variant = "success",
  ...props
}: React.ComponentProps<typeof ToastPrimitive.Root> & {
  variant?: "success" | "error";
}) {
  const isError = variant === "error";

  return (
    <ToastPrimitive.Root
      data-slot="toast"
      data-variant={variant}
      type={isError ? "foreground" : "background"}
      duration={isError ? Infinity : 6000}
      {...props}
      role={isError ? "alert" : "status"}
      className={cn(
        "pointer-events-auto relative flex w-full items-start justify-between gap-4 border border-brand-ink bg-white p-4 text-brand-ink",
        "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:duration-200",
        "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-160",
        className,
      )}
    />
  );
}

function ToastTitle({ className, ...props }: React.ComponentProps<typeof ToastPrimitive.Title>) {
  return (
    <ToastPrimitive.Title
      data-slot="toast-title"
      className={cn("type-small font-medium", className)}
      {...props}
    />
  );
}

function ToastDescription({
  className,
  ...props
}: React.ComponentProps<typeof ToastPrimitive.Description>) {
  return (
    <ToastPrimitive.Description
      data-slot="toast-description"
      className={cn("type-small text-slate", className)}
      {...props}
    />
  );
}

function ToastAction({ className, ...props }: React.ComponentProps<typeof ToastPrimitive.Action>) {
  return (
    <ToastPrimitive.Action
      data-slot="toast-action"
      className={cn(
        "type-small shrink-0 text-brand-ink underline decoration-1 underline-offset-[3px] outline-none hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
      {...props}
    />
  );
}

function ToastClose({
  className,
  children,
  ...props
}: React.ComponentProps<typeof ToastPrimitive.Close>) {
  return (
    <ToastPrimitive.Close
      data-slot="toast-close"
      aria-label="Close"
      className={cn(
        "inline-flex size-6 shrink-0 items-center justify-center text-brand-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
      {...props}
    >
      {children ?? <XIcon aria-hidden="true" className="size-4" />}
    </ToastPrimitive.Close>
  );
}

export {
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastAction,
  ToastClose,
};
