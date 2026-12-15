import * as React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

export type MetricIconTone = "lilac" | "success" | "warning" | "lime";

const TONE_MAP: Record<MetricIconTone, string> = {
  lilac: "bg-secondary text-primary",
  success: "bg-success-surface text-success",
  warning: "bg-warning-surface text-warning",
  lime: "bg-brand-lime/65 text-brand-lime-foreground",
};

export interface MetricCardProps {
  label: string;
  value: string;
  detail: string;
  icon: React.ReactNode;
  tone?: MetricIconTone;
  period?: string;
  href?: string;
  className?: string;
}

export function MetricCard({
  label,
  value,
  detail,
  icon,
  tone = "lilac",
  period,
  href,
  className,
}: MetricCardProps) {
  const cardBody = (
    <Card
      className={cn(
        "flex h-full flex-col gap-2.5 p-5 transition-all duration-150",
        href && "group-hover:-translate-y-0.5 group-hover:border-primary/40",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]",
            TONE_MAP[tone],
          )}
        >
          {icon}
        </div>
        {period && (
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            {period}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        {href && (
          <ArrowUpRight
            className="h-3.5 w-3.5 text-muted-foreground transition-colors group-hover:text-primary"
            aria-hidden="true"
          />
        )}
      </div>

      <strong className="staynest-money text-2xl font-extrabold tracking-tight text-foreground sm:text-[26px]">
        {value}
      </strong>
      <span className="text-xs text-muted-foreground">{detail}</span>
    </Card>
  );

  if (href) {
    return (
      <Link href={href} className="group block rounded-[20px] staynest-focus">
        {cardBody}
      </Link>
    );
  }

  return cardBody;
}
