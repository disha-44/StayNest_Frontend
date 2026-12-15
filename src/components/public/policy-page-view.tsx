"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUp, BookOpen, Clock, FileText, Mail } from "lucide-react";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton, Skeleton } from "@/components/feedback/skeleton";
import { PublicPageHeader } from "@/components/public/public-page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { publicContentService } from "@/mock/services/public-content.service";
import type { PublicPolicyPageDto, PublicPolicySlug } from "@/types/entities";

export interface PolicyPageViewProps {
  slug: PublicPolicySlug;
}

export function PolicyPageView({ slug }: PolicyPageViewProps) {
  const [policy, setPolicy] = React.useState<PublicPolicyPageDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [reloadTick, setReloadTick] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    async function load() {
      const res = await publicContentService.getPolicyBySlug(slug);
      if (!active) return;
      if (!res.success) {
        setErrorMessage(res.error.message);
        setRequestId(res.requestId);
        setIsLoading(false);
        return;
      }
      setPolicy(res.data);
      setIsLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug, reloadTick]);

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading policy document">
        <Skeleton className="h-40 w-full rounded-[20px]" />
        <div className="grid gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
          <CardSkeleton />
          <div className="space-y-4">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        </div>
      </div>
    );
  }

  if (errorMessage || !policy) {
    return (
      <ErrorState
        message={errorMessage ?? "Unable to load policy document."}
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
    <div id="policy-top" className="space-y-8 sm:space-y-10">
      <PublicPageHeader
        breadcrumbLabel={policy.breadcrumbLabel}
        eyebrow={policy.eyebrow}
        title={policy.title}
        subtitle={policy.subtitle}
        demoNotice={policy.demoNotice}
        actions={
          <Badge variant="lime" className="shrink-0">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            {policy.draftStatusBadge}
          </Badge>
        }
      />

      {/* Last-Updated Placeholder Metadata Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-border bg-card px-4 py-3 text-xs text-muted-foreground staynest-shadow-card">
        <span className="inline-flex items-center gap-2 font-medium text-foreground">
          <Clock className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span>{policy.lastUpdatedLabel}</span>
        </span>

        <Link
          href="/contact"
          className="inline-flex items-center gap-1 font-semibold text-primary hover:underline staynest-focus rounded-sm"
        >
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          Contact Demo Desk
        </Link>
      </div>

      {/* Responsive TOC + Readable Policy Sections */}
      <div className="grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-8">
        {/* Table of Contents (Sticky on desktop, top card on mobile) */}
        <aside aria-label="Policy table of contents" className="lg:sticky lg:top-24">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle
                as="h2"
                className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-primary"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                On this page
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <nav aria-label="Policy sections">
                <ul className="space-y-1 text-xs sm:text-sm">
                  {policy.sections.map((section) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="block rounded-[10px] px-2.5 py-2 font-medium text-foreground/85 transition-colors hover:bg-secondary/60 hover:text-primary staynest-focus"
                      >
                        {section.heading}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="border-t border-border pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={scrollToTop}
                  className="w-full justify-start text-xs font-semibold"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to top
                </Button>
              </div>
            </CardContent>
          </Card>
        </aside>

        {/* Main Policy Content Column */}
        <div className="min-w-0 max-w-3xl space-y-5">
          {policy.sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-heading`}
              className="scroll-mt-24"
            >
              <Card>
                <CardHeader className="pb-3">
                  <h2
                    id={`${section.id}-heading`}
                    className="text-lg font-bold tracking-tight text-foreground sm:text-xl"
                  >
                    {section.heading}
                  </h2>
                  {section.summary && (
                    <p className="text-xs font-medium text-primary sm:text-sm">
                      {section.summary}
                    </p>
                  )}
                </CardHeader>

                <CardContent className="space-y-3 text-sm leading-relaxed text-foreground/90">
                  {section.paragraphs.map((para) => (
                    <p key={para}>{para}</p>
                  ))}

                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="list-disc space-y-1.5 pl-5 text-sm text-foreground/85">
                      {section.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  )}

                  {section.note && (
                    <p className="rounded-[12px] border border-border bg-muted/40 px-3.5 py-2.5 text-xs font-medium text-muted-foreground">
                      {section.note}
                    </p>
                  )}
                </CardContent>
              </Card>
            </section>
          ))}

          {/* Related Policies */}
          {policy.crossLinks.length > 0 && (
            <section aria-labelledby="related-policies-heading" className="pt-2">
              <h2
                id="related-policies-heading"
                className="mb-3 text-base font-bold text-foreground sm:text-lg"
              >
                Related Policies &amp; Trust Information
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {policy.crossLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="group flex flex-col justify-between gap-2 rounded-[16px] border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-secondary/35 staynest-focus"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-foreground group-hover:text-primary">
                        {link.label}
                      </p>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {link.description}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                      Read document
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Contact / Help Section + Back to top */}
          <Card className="border-primary/20 bg-secondary/40">
            <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-foreground">
                  {policy.contactPrompt.heading}
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {policy.contactPrompt.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button variant="primary" size="sm" asChild>
                  <Link href={policy.contactPrompt.primaryCtaHref}>
                    {policy.contactPrompt.primaryCtaLabel}
                  </Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link href={policy.contactPrompt.secondaryCtaHref}>
                    {policy.contactPrompt.secondaryCtaLabel}
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={scrollToTop}
                  aria-label="Scroll back to top of page"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  Top
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
