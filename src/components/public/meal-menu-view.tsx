"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Info, Utensils } from "lucide-react";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton, Skeleton } from "@/components/feedback/skeleton";
import { PublicPageHeader } from "@/components/public/public-page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import { publicContentService } from "@/mock/services/public-content.service";
import type { PublicMealDietType, PublicMealMenuPageDto } from "@/types/entities";

type DietFilter = "ALL" | "VEG" | "NON_VEG_OPTIONS";

export function MealMenuView() {
  const [content, setContent] = React.useState<PublicMealMenuPageDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [reloadTick, setReloadTick] = React.useState(0);

  const [dietFilter, setDietFilter] = React.useState<DietFilter>("ALL");
  const [selectedDayCode, setSelectedDayCode] = React.useState<string>("MON");

  React.useEffect(() => {
    let active = true;
    async function load() {
      const res = await publicContentService.getMealMenuContent();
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

  const matchesDiet = (dietType: PublicMealDietType) => {
    if (dietFilter === "ALL") return true;
    if (dietFilter === "VEG") return dietType === "VEG" || dietType === "VEG_AND_NON_VEG";
    return dietType === "NON_VEG" || dietType === "VEG_AND_NON_VEG";
  };

  if (isLoading) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading Meal Menu page">
        <Skeleton className="h-36 w-full rounded-[20px]" />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (errorMessage || !content) {
    return (
      <ErrorState
        message={errorMessage ?? "Unable to load Meal Menu preview."}
        requestId={requestId}
        onRetry={() => {
          setIsLoading(true);
          setErrorMessage(null);
          setReloadTick((t) => t + 1);
        }}
      />
    );
  }

  const activeMobileDay =
    content.weeklySchedule.find((d) => d.dayCode === selectedDayCode) ??
    content.weeklySchedule[0];

  const getDietBadgeClass = (dietType: PublicMealDietType) => {
    if (dietType === "VEG") {
      return "border-success/30 bg-success-surface text-success";
    }
    if (dietType === "NON_VEG") {
      return "border-warning/30 bg-warning-surface text-warning";
    }
    return "border-primary/25 bg-secondary text-primary";
  };

  return (
    <div className="space-y-8 sm:space-y-10">
      <PublicPageHeader
        breadcrumbLabel="Meal Menu"
        eyebrow={content.eyebrow}
        title={content.title}
        subtitle={content.subtitle}
        demoNotice={content.demoNotice}
        actions={
          <Button variant="primary" asChild>
            <Link href="/properties?amenities=MEALS">
              Explore Meal-Enabled Stays
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      {/* Property Meal Availability Clarification */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Utensils className="h-5 w-5 text-primary" aria-hidden="true" />
              Sample properties offering meal plans
            </CardTitle>
            <p className="text-xs text-muted-foreground sm:text-sm">
              {content.mealServiceNote}
            </p>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {content.propertiesWithMeals.map((item) => (
              <div
                key={item.propertySlug}
                className="flex flex-col justify-between gap-2 rounded-[12px] border border-border bg-muted/25 p-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                    <Link
                      href={`/properties/${item.propertySlug}`}
                      className="text-sm font-bold text-foreground hover:text-primary hover:underline"
                    >
                      {item.propertyName}
                    </Link>
                    <span className="text-xs text-muted-foreground">· {item.locality}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{item.mealPolicyNote}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Info className="h-5 w-5 text-primary" aria-hidden="true" />
              Properties without bundled meal plans
            </CardTitle>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Not every residence on StayNest includes catering. Room-only stays omit meal plans cleanly.
            </p>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {content.propertiesWithoutIncludedMeals.map((item) => (
              <div
                key={item.propertySlug}
                className="rounded-[12px] border border-border bg-muted/20 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Link
                      href={`/properties/${item.propertySlug}`}
                      className="text-sm font-bold text-foreground hover:text-primary hover:underline"
                    >
                      {item.propertyName}
                    </Link>
                    <span className="ml-1.5 text-xs text-muted-foreground">· {item.locality}</span>
                  </div>
                  <Badge variant="neutral">No default meals</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{item.note}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Dietary Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">
            Sample Weekly Schedule
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Covers Breakfast, Lunch, Evening Snacks, and Dinner for sample meal-enabled properties.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter menu by dietary preference">
          {(
            [
              { value: "ALL", label: "All Meals" },
              { value: "VEG", label: "Vegetarian Friendly" },
              { value: "NON_VEG_OPTIONS", label: "Includes Non-Veg Option" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={dietFilter === opt.value}
              onClick={() => setDietFilter(opt.value)}
              className={cn(
                "min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition-colors staynest-focus cursor-pointer sm:text-sm",
                dietFilter === opt.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-muted",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Day Picker + Stacked Meal Cards */}
      {activeMobileDay ? (
        <>
          <div className="space-y-4 md:hidden">
            <div
              className="flex gap-1.5 overflow-x-auto pb-1"
              role="tablist"
              aria-label="Select day of week"
            >
              {content.weeklySchedule.map((day) => {
                const active = day.dayCode === activeMobileDay.dayCode;
                return (
                  <button
                    key={day.dayCode}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedDayCode(day.dayCode)}
                    className={cn(
                      "min-h-[44px] shrink-0 rounded-[12px] border px-3.5 py-2 text-xs font-bold transition-colors staynest-focus cursor-pointer",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-foreground hover:bg-muted",
                    )}
                  >
                    {day.dayLabel.slice(0, 3)}
                  </button>
                );
              })}
            </div>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">{activeMobileDay.dayLabel} Sample Menu</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {activeMobileDay.meals
                  .filter((m) => matchesDiet(m.dietType))
                  .map((meal) => (
                    <div
                      key={`${activeMobileDay.dayCode}-${meal.slot}`}
                      className="rounded-[12px] border border-border bg-muted/20 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-foreground">{meal.slotLabel}</span>
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                            getDietBadgeClass(meal.dietType),
                          )}
                        >
                          {meal.dietLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">
                        {meal.timingLabel}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-foreground/90">
                        {meal.itemsSummary}
                      </p>
                    </div>
                  ))}
              </CardContent>
            </Card>
          </div>

          {/* Desktop Weekly Grid */}
          <div className="hidden gap-4 md:grid lg:grid-cols-2">
            {content.weeklySchedule.map((day) => {
              const filteredMeals = day.meals.filter((m) => matchesDiet(m.dietType));
              return (
                <Card key={day.dayCode} className="overflow-hidden">
                  <CardHeader className="border-b border-border bg-muted/30 py-3.5">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{day.dayLabel}</CardTitle>
                      <Badge variant="neutral">Sample Cycle</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="divide-y divide-border/70 py-2">
                    {filteredMeals.map((meal) => (
                      <div key={`${day.dayCode}-${meal.slot}`} className="space-y-1.5 py-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-baseline gap-2">
                            <span className="text-sm font-bold text-foreground">
                              {meal.slotLabel}
                            </span>
                            <span className="text-xs text-muted-foreground">{meal.timingLabel}</span>
                          </div>
                          <span
                            className={cn(
                              "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                              getDietBadgeClass(meal.dietType),
                            )}
                          >
                            {meal.dietLabel}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-foreground/90 sm:text-sm">
                          {meal.itemsSummary}
                        </p>
                      </div>
                    ))}
                    {filteredMeals.length === 0 && (
                      <p className="py-4 text-xs text-muted-foreground">
                        No meal slots match this dietary filter on {day.dayLabel}.
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Weekly sample meal schedules are currently unavailable for public display.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
