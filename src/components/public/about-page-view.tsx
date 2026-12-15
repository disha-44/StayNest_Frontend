"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Compass, Layers, ShieldCheck } from "lucide-react";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton, Skeleton } from "@/components/feedback/skeleton";
import { BenefitsSection } from "@/components/public/benefits-section";
import { HowItWorks } from "@/components/public/how-it-works";
import { PublicCTA } from "@/components/public/public-cta";
import { PublicPageHeader } from "@/components/public/public-page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { publicContentService } from "@/mock/services/public-content.service";
import type { PublicAboutContentDto } from "@/types/entities";

const PILLAR_ICONS = {
  compass: Compass,
  layers: Layers,
  shield: ShieldCheck,
} as const;

export function AboutPageView() {
  const [content, setContent] = React.useState<PublicAboutContentDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [refreshTick, setRefreshTick] = React.useState(0);

  const retry = () => {
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshTick((t) => t + 1);
  };

  React.useEffect(() => {
    let active = true;
    async function load() {
      const res = await publicContentService.getAboutContent();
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
  }, [refreshTick]);

  if (isLoading) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading About page">
        <Skeleton className="h-36 w-full rounded-[20px]" />
        <div className="grid gap-5 md:grid-cols-3">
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
        message={errorMessage ?? "Unable to load About page details."}
        requestId={requestId}
        onRetry={retry}
      />
    );
  }

  return (
    <div className="space-y-10 sm:space-y-12">
      <PublicPageHeader
        breadcrumbLabel="About"
        eyebrow={content.eyebrow}
        title={content.title}
        subtitle={content.subtitle}
        demoNotice={content.demoNotice}
        actions={
          <Button variant="primary" asChild>
            <Link href="/properties">
              Explore Properties
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      <section aria-labelledby="about-approach-heading" className="space-y-6">
        <div className="grid gap-6 rounded-[24px] border border-border bg-card p-6 sm:p-8 lg:grid-cols-[1.15fr_1fr] staynest-shadow-card">
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">
              {content.whatIsStayNest.eyebrow}
            </p>
            <h2
              id="about-approach-heading"
              className="text-2xl font-extrabold text-foreground sm:text-3xl"
            >
              {content.whatIsStayNest.heading}
            </h2>
            <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {content.whatIsStayNest.paragraphs.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
          </div>

          <div className="grid gap-4">
            {content.whatIsStayNest.pillars.map((pillar) => {
              const Icon = PILLAR_ICONS[pillar.iconKey];
              return (
                <Card key={pillar.id} className="flex items-start gap-3.5 bg-background/60 p-4 shadow-none">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-secondary text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground sm:text-base">
                      {pillar.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {pillar.description}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <BenefitsSection content={content.benefits} />

      <HowItWorks content={content.howItWorks} />

      <PublicCTA content={content.cta} />
    </div>
  );
}
