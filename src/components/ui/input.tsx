import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", hasError = false, ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        aria-invalid={hasError || undefined}
        className={cn(
          "flex min-h-[48px] w-full rounded-[12px] border bg-card px-3.5 py-2.5 text-base text-foreground placeholder:text-muted-foreground transition-colors duration-[var(--duration-control)] staynest-focus disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 read-only:bg-muted/60",
          hasError ? "border-destructive" : "border-input",
          className,
        )}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";
