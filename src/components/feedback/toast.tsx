"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type ToastVariant = "default" | "success" | "warning" | "error";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
  durationMs?: number;
}

interface ToastContextValue {
  notify: (toast: Omit<ToastItem, "id">) => void;
  dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = React.useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const duration = toast.durationMs ?? 4500;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      if (duration > 0) {
        setTimeout(() => {
          dismiss(id);
        }, duration);
      }
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ notify, dismiss }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-20 right-4 z-50 flex w-[min(380px,calc(100vw-32px))] flex-col gap-2 md:bottom-6 md:right-6"
      >
        {toasts.map((item) => {
          const isError = item.variant === "error";
          return (
            <div
              key={item.id}
              role={isError ? "alert" : "status"}
              className={cn(
                "pointer-events-auto flex items-start gap-3 rounded-[14px] p-4 staynest-shadow-overlay",
                isError
                  ? "border border-danger/30 bg-danger-surface text-foreground"
                  : "bg-brand-dark text-white",
              )}
            >
              <span className="mt-0.5 shrink-0">
                {isError ? (
                  <AlertCircle className="h-5 w-5 text-danger" aria-hidden="true" />
                ) : item.variant === "success" ? (
                  <CheckCircle2 className="h-5 w-5 text-brand-lime" aria-hidden="true" />
                ) : (
                  <Info className="h-5 w-5 text-brand-lime" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{item.title}</p>
                {item.description && (
                  <p
                    className={cn(
                      "mt-0.5 text-xs",
                      isError ? "text-foreground/80" : "text-white/80",
                    )}
                  >
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className={cn(
                  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] transition-colors staynest-focus cursor-pointer",
                  isError
                    ? "text-foreground hover:bg-danger/10"
                    : "text-white/80 hover:bg-white/10 hover:text-white",
                )}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
