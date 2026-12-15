"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Lock,
  Moon,
  Shield,
  Sparkles,
  Users,
  Utensils,
  Wallet,
  Wifi,
} from "lucide-react";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton, Skeleton } from "@/components/feedback/skeleton";
import { PublicPageHeader } from "@/components/public/public-page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { publicContentService } from "@/mock/services/public-content.service";
import type { PublicHouseRulesPageDto, PublicRuleSectionDto } from "@/types/entities";

const RULE_ICONS: Record<
  PublicRuleSectionDto["iconKey"],
  React.ComponentType<{ className?: string }>
> = {
  shield: Shield,
  users: Users,
  moon: Moon,
  sparkles: Sparkles,
  wifi: Wifi,
  utensils: Utensils,
  lock: Lock,
  wallet: Wallet,
};

export function HouseRulesView() {
  const [content, setContent] = React.useState<PublicHouseRulesPageDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [reloadTick, setReloadTick] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    async function load() {
      const res = await publicContentService.getHouseRulesContent();
      if (!active) return;
      if (!res.success) {
        setErrorMessage(res.error.message);
        setRequestId(res.requestId);
        setIsLoading(false);
        return;
      }
      setContent(res.data);
      setIsLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  if (isLoading) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading House Rules page">
        <Skeleton className="h-36 w-full rounded-[20px]" />
        <div className="grid gap-5 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    );
  }

  if (errorMessage || !content) {
    return (
      <ErrorState
        message={errorMessage ?? "Unable to load House Rules."}
        requestId={requestId}
        onRetry={() => {
          setIsLoading(true);
          setErrorMessage(null);
          setReloadTick((t) => t + 1);
        }}
      />
    );
  }

  return (
    <div className="space-y-8 sm:space-y-10">
      <PublicPageHeader
        breadcrumbLabel="House Rules"
        eyebrow={content.eyebrow}
        title={content.title}
        subtitle={content.subtitle}
        demoNotice={content.demoNotice}
        actions={
          <Button variant="primary" asChild>
            <Link href="/properties">
              Compare Property Policies
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      <section aria-label="Configurable house rule sections" className="grid gap-5 md:grid-cols-2">
        {content.sections.map((section) => {
          const Icon = RULE_ICONS[section.iconKey];
          return (
            <Card key={section.id} className="flex flex-col justify-between">
              <CardHeader className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-secondary text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-lg">{section.title}</CardTitle>
                  </div>
                  <Badge variant="neutral">Sample Template</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{section.summary}</p>
              </CardHeader>

              <CardContent className="space-y-4">
                <ul className="list-disc space-y-2 pl-5 text-xs leading-relaxed text-foreground/90 sm:text-sm">
                  {section.items.map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ul>

                <p className="rounded-[10px] border border-border bg-muted/40 px-3 py-2 text-[11px] font-medium text-muted-foreground">
                  Scope: {section.configurableNote}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section aria-labelledby="property-variations-heading" className="space-y-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">
            PROPERTY-SPECIFIC EXAMPLES
          </p>
          <h2
            id="property-variations-heading"
            className="mt-1 text-xl font-extrabold text-foreground sm:text-2xl"
          >
            How sample residences configure individual rules
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {content.propertyVariationExamples.map((example) => (
            <Card key={example.propertySlug} className="flex flex-col justify-between p-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-foreground">
                    {example.propertyName}
                  </h3>
                  <Badge variant="lime">{example.accommodationTypeLabel}</Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {example.highlight}
                </p>
              </div>

              <div className="pt-4">
                <Button variant="outline" size="sm" className="w-full" asChild>
                  <Link href={`/properties/${example.propertySlug}`}>
                    View Property Details
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
