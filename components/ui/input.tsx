import * as React from "react";
import { cn } from "@/lib/utils";

export const fieldClass =
  "h-9 w-full rounded-lg border border-border bg-surface-2 px-3 text-[13px] text-text placeholder:text-muted/70 transition-colors hover:border-[color-mix(in_srgb,var(--border)_60%,var(--muted))] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary disabled:opacity-50 aria-[invalid=true]:border-danger";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = "text", ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(fieldClass, type === "number" && "font-mono tabular-nums", className)}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(fieldClass, "h-auto min-h-20 py-2 leading-5", className)} {...props} />
));
Textarea.displayName = "Textarea";
