"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  ChevronRight,
  Inbox,
  Info,
  Layers,
  Search,
  Sparkles,
} from "lucide-react";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton, Skeleton } from "@/components/feedback/skeleton";
import { OwnerLeadForm } from "@/components/public/owner-lead-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { publicContentService } from "@/mock/services/public-content.service";
import type {
  PublicListPropertyPageDto,
  PublicOwnerBenefitItemDto,
} from "@/types/entities";

const BENEFIT_ICONS: Record<
  PublicOwnerBenefitItemDto["iconKey"],
  React.ComponentType<{ className?: string }>
> = {
  search: Search,
  layers: Layers,
  inbox: Inbox,
  sparkles: Sparkles,
  building: Building2,
};

export function ListPropertyPageView() {
  const [content, setContent] = React.useState<PublicListPropertyPageDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [reloadTick, setReloadTick] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    async function load() {
      const res = await publicContentService.getListPropertyPageContent();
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
      <div
        className="space-y-8"
        aria-busy="true"
        aria-label="Loading List Your Property page"
      >
        <Skeleton className="h-64 w-full rounded-[24px]" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <Skeleton className="h-96 w-full rounded-[20px]" />
      </div>
    );
  }

  if (errorMessage || !content) {
    return (
      <ErrorState
        message={errorMessage ?? "Unable to load List Your Property content."}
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
    <div className="space-y-12 sm:space-y-14">
      {/* Breadcrumb + Demo Scope Notice */}
      <div className="space-y-4">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground sm:text-sm"
        >
          <Link href="/" className="rounded-sm transition-colors hover:text-primary staynest-focus">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-semibold text-foreground" aria-current="page">
            List Your Property
          </span>
        </nav>

        {/* Hero Section */}
        <section
          aria-labelledby="list-property-hero-heading"
          className="staynest-hero px-6 py-10 sm:px-10 sm:py-12"
        >
          <div className="max-w-3xl space-y-5">
            <Badge
              variant="lilac"
              className="max-w-full whitespace-normal border border-white/20 bg-white/10 text-brand-lime"
            >
              {content.eyebrow}
            </Badge>

            <h1
              id="list-property-hero-heading"
              className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl"
            >
              {content.hero.heading}
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
              {content.hero.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button variant="lime" size="lg" asChild>
                <a href={content.hero.primaryCtaHref}>
                  {content.hero.primaryCtaLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </Button>

              <Button
                variant="outline"
                size="lg"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                asChild
              >
                <Link href={content.hero.secondaryCtaHref}>
                  {content.hero.secondaryCtaLabel}
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <div
          role="note"
          className="flex items-start gap-2.5 rounded-[14px] border border-primary/20 bg-secondary/50 px-4 py-3 text-xs leading-relaxed text-foreground/90 sm:text-sm"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p>{content.demoNotice}</p>
        </div>
      </div>

      {/* Benefits Section */}
      <section aria-labelledby="owner-benefits-heading" className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">
            {content.benefits.eyebrow}
          </p>
          <h2
            id="owner-benefits-heading"
            className="text-2xl font-extrabold text-foreground sm:text-3xl"
          >
            {content.benefits.heading}
          </h2>
          <p className="text-sm text-muted-foreground sm:text-base">
            {content.benefits.subheading}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {content.benefits.items.map((item) => {
            const Icon = BENEFIT_ICONS[item.iconKey] ?? Building2;
            return (
              <Card key={item.id}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-secondary text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works (Illustrative Process) */}
      <section aria-labelledby="owner-how-it-works-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">
              {content.howItWorks.eyebrow}
            </p>
            <h2
              id="owner-how-it-works-heading"
              className="text-2xl font-extrabold text-foreground sm:text-3xl"
            >
              {content.howItWorks.heading}
            </h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              {content.howItWorks.subheading}
            </p>
          </div>
          <Badge variant="neutral">Illustrative Workflow</Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {content.howItWorks.steps.map((step) => (
            <Card key={step.stepNumber}>
              <CardContent className="space-y-3 p-5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-extrabold text-primary">
                  {step.stepNumber}
                </span>
                <h3 className="text-base font-bold text-foreground">{step.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Owner Lead Enquiry Form */}
      <section aria-label="Property listing enquiry form">
        <OwnerLeadForm
          propertyTypeOptions={content.propertyTypeOptions}
          accommodationTypeOptions={content.accommodationTypeOptions}
          privacyNote={content.privacyNote}
        />
      </section>
    </div>
  );
}
