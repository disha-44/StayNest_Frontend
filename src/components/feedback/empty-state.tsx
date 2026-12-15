import * as React from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  headingAs?: "h1" | "h2" | "h3";
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  headingAs = "h3",
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[20px] border border-dashed border-border bg-card px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[14px] bg-secondary text-primary">
        {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
      </div>
      {headingAs === "h1" ? (
        <h1 className="text-2xl font-extrabold text-foreground sm:text-3xl">{title}</h1>
      ) : headingAs === "h2" ? (
        <h2 className="text-lg font-bold text-foreground">{title}</h2>
      ) : (
        <h3 className="text-base font-bold text-foreground">{title}</h3>
      )}
      {description && (
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
