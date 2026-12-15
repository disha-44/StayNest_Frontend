import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError = false, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        aria-invalid={hasError || undefined}
        className={cn(
          "flex min-h-[96px] w-full rounded-[12px] border bg-card px-3.5 py-2.5 text-base text-foreground placeholder:text-muted-foreground transition-colors duration-[var(--duration-control)] staynest-focus disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 resize-y",
          hasError ? "border-destructive" : "border-input",
          className,
        )}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";
