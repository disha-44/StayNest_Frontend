import * as React from "react";
import { AlertCircle, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { SupportedHttpErrorStatus } from "@/types/api";

export interface ErrorStateProps {
  title?: string;
  message: string;
  statusCode?: SupportedHttpErrorStatus;
  requestId?: string;
  onRetry?: () => void;
  action?: React.ReactNode;
  className?: string;
}

export function ErrorState({
  title,
  message,
  statusCode,
  requestId,
  onRetry,
  action,
  className,
}: ErrorStateProps) {
  const isPermission = statusCode === 401 || statusCode === 403;
  const resolvedTitle =
    title ??
    (statusCode === 403
      ? "Access restricted"
      : statusCode === 404
        ? "Record not found"
        : statusCode === 409
          ? "Update conflict"
          : "Something went wrong");

  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start gap-4 rounded-[20px] border border-danger/25 bg-danger-surface/50 p-5 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="flex items-start gap-3.5">
        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-danger-surface text-danger">
          {isPermission ? (
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          )}
        </div>
        <div>
          <h3 className="text-base font-bold text-foreground">{resolvedTitle}</h3>
          <p className="mt-1 text-sm text-foreground/85">{message}</p>
          {requestId && (
            <p className="mt-1.5 text-xs text-muted-foreground">
              Reference ID: <span className="font-mono">{requestId}</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </Button>
        )}
        {action}
      </div>
    </div>
  );
}
