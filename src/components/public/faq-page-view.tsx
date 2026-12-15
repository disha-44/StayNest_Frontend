"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, HelpCircle } from "lucide-react";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton, Skeleton } from "@/components/feedback/skeleton";
import { PublicPageHeader } from "@/components/public/public-page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import { publicContentService } from "@/mock/services/public-content.service";
import type { PublicFaqPageDto } from "@/types/entities";

export function FaqPageView() {
  const [content, setContent] = React.useState<PublicFaqPageDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [reloadTick, setReloadTick] = React.useState(0);

  const [selectedCategory, setSelectedCategory] = React.useState<string>("ALL");
  const [openIds, setOpenIds] = React.useState<Set<string>>(() => new Set(["faq_find_1"]));

  React.useEffect(() => {
    let active = true;
    async function load() {
      const res = await publicContentService.getFaqContent();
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

  const toggleItem = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading FAQ page">
        <Skeleton className="h-36 w-full rounded-[20px]" />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (errorMessage || !content) {
    return (
      <ErrorState
        message={errorMessage ?? "Unable to load FAQ content."}
        requestId={requestId}
        onRetry={() => {
          setIsLoading(true);
          setErrorMessage(null);
          setReloadTick((t) => t + 1);
        }}
      />
    );
  }

  const visibleCategories =
    selectedCategory === "ALL"
      ? content.categories
      : content.categories.filter((cat) => cat.id === selectedCategory);

  const allVisibleIds = visibleCategories.flatMap((c) => c.items.map((i) => i.id));

  return (
    <div className="space-y-8 sm:space-y-10">
      <PublicPageHeader
        breadcrumbLabel="FAQ"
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter FAQ by category"
        >
          <button
            type="button"
            aria-pressed={selectedCategory === "ALL"}
            onClick={() => setSelectedCategory("ALL")}
            className={cn(
              "min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition-colors staynest-focus cursor-pointer sm:text-sm",
              selectedCategory === "ALL"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-muted",
            )}
          >
            All Categories
          </button>

          {content.categories.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  "min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition-colors staynest-focus cursor-pointer sm:text-sm",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:bg-muted",
                )}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpenIds(new Set(allVisibleIds))}
          >
            Expand All
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpenIds(new Set())}
          >
            Collapse All
          </Button>
        </div>
      </div>

      <div className="space-y-6">
        {visibleCategories.map((category) => (
          <Card key={category.id}>
            <CardHeader>
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-secondary text-primary">
                  <HelpCircle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <CardTitle as="h2" className="text-xl">
                    {category.label}
                  </CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {category.description}
                  </p>
                </div>
              </div>
            </CardHeader>

            <CardContent className="divide-y divide-border/80 pt-0">
              {category.items.map((item) => {
                const isOpen = openIds.has(item.id);
                const panelId = `faq-panel-${item.id}`;
                const triggerId = `faq-trigger-${item.id}`;

                return (
                  <div key={item.id} className="py-1">
                    <h3>
                      <button
                        id={triggerId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleItem(item.id)}
                        className="flex min-h-[48px] w-full items-center justify-between gap-4 py-3 text-left text-sm font-bold text-foreground transition-colors hover:text-primary staynest-focus cursor-pointer rounded-[10px] sm:text-base"
                      >
                        <span>{item.question}</span>
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-[var(--duration-control)]",
                            isOpen && "rotate-180 text-primary",
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>

                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      hidden={!isOpen}
                      className="pb-4 pr-6 text-xs leading-relaxed text-muted-foreground sm:text-sm"
                    >
                      {item.answer}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-foreground">Still have questions?</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Check sample house rules, weekly dining previews, or send us a message on the Contact page.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" asChild>
            <Link href="/rules">House Rules</Link>
          </Button>
          <Button variant="primary" asChild>
            <Link href="/contact">Contact Demo Team</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
