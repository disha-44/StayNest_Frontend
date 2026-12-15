import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface LoadingIndicatorProps {
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-7 w-7",
};

export function LoadingIndicator({
  label = "Loading…",
  size = "md",
  className,
}: LoadingIndicatorProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        "inline-flex items-center gap-2.5 text-sm font-medium text-muted-foreground",
        className,
      )}
    >
      <Loader2
        className={cn("animate-spin text-primary", SIZE_MAP[size])}
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
}
