import { Home } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export interface BrandMarkProps {
  href?: string;
  inverted?: boolean;
  compact?: boolean;
  className?: string;
}

export function BrandMark({
  href = "/",
  inverted = false,
  compact = false,
  className,
}: BrandMarkProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "grid place-items-center rounded-[13px] bg-brand-lime text-brand-dark shrink-0",
          compact ? "h-8 w-8 rounded-[10px]" : "h-9 w-9",
        )}
      >
        <Home className={compact ? "h-4 w-4" : "h-5 w-5"} aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-extrabold tracking-[-0.04em]",
            compact ? "text-lg" : "text-[22px]",
            inverted ? "text-white" : "text-foreground",
          )}
        >
          staynest
        </span>
        {!compact && (
          <span
            className={cn(
              "mt-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
              inverted ? "text-white/70" : "text-muted-foreground",
            )}
          >
            LIVE BETTER.
          </span>
        )}
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex items-center rounded-[10px] staynest-focus">
      {content}
    </Link>
  );
}
