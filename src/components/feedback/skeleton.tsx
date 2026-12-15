import * as React from "react";
import { cn } from "@/lib/utils/cn";

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-[12px] bg-muted", className)}
      {...props}
    />
  );
}

export function CardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading content"
      className="rounded-[20px] border border-border bg-card p-5 staynest-shadow-card"
    >
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-3 h-8 w-36" />
      <Skeleton className="mt-3 h-4 w-48" />
    </div>
  );
}
