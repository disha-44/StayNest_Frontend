import * as React from "react";
import Link from "next/link";
import { ChevronRight, Info } from "lucide-react";

export interface PublicPageHeaderProps {
  breadcrumbLabel: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  demoNotice?: string;
  actions?: React.ReactNode;
}

export function PublicPageHeader({
  breadcrumbLabel,
  eyebrow,
  title,
  subtitle,
  demoNotice,
  actions,
}: PublicPageHeaderProps) {
  return (
    <header className="space-y-5 border-b border-border pb-6">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground sm:text-sm"
      >
        <Link href="/" className="transition-colors hover:text-primary staynest-focus rounded-sm">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-semibold text-foreground">{breadcrumbLabel}</span>
      </nav>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">
            {eyebrow}
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {title}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {subtitle}
          </p>
        </div>

        {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
      </div>

      {demoNotice && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-[14px] border border-primary/20 bg-secondary/50 px-4 py-3 text-xs leading-relaxed text-foreground/90 sm:text-sm"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p>{demoNotice}</p>
        </div>
      )}
    </header>
  );
}
