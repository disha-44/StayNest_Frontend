"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  BadgeCheck,
  Info,
  LogIn,
  MessageSquare,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Star,
} from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { StarRating } from "@/components/public/star-rating";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils/cn";
import { formatDateLabel } from "@/lib/utils/format";
import { publicPropertyService } from "@/mock/services/public-property.service";
import type { PaginationMeta } from "@/types/common";
import type {
  PublicPropertyRatingSummaryDto,
  PublicPropertyReviewDto,
  PublicReviewEligibilityDto,
  PublicReviewSortOption,
} from "@/types/entities";

const RATING_FILTER_OPTIONS: { value: "ALL" | 5 | 4 | 3 | 2 | 1; label: string }[] = [
  { value: "ALL", label: "All ratings" },
  { value: 5, label: "5 stars" },
  { value: 4, label: "4 stars" },
  { value: 3, label: "3 stars" },
  { value: 2, label: "2 stars" },
  { value: 1, label: "1 star" },
];

const SORT_OPTIONS: { value: PublicReviewSortOption; label: string }[] = [
  { value: "recent", label: "Most recent" },
  { value: "highest", label: "Highest rated" },
  { value: "lowest", label: "Lowest rated" },
];

const PAGE_SIZE = 4;

export interface PropertyReviewsSectionProps {
  propertyId: string;
  propertySlug: string;
  propertyName: string;
  initialSummary?: PublicPropertyRatingSummaryDto | null;
}

export function PropertyReviewsSection({
  propertyId,
  propertySlug,
  propertyName,
  initialSummary = null,
}: PropertyReviewsSectionProps) {
  const [summary, setSummary] = React.useState<PublicPropertyRatingSummaryDto | null>(
    initialSummary,
  );
  const [eligibility, setEligibility] = React.useState<PublicReviewEligibilityDto | null>(
    null,
  );
  const [reviews, setReviews] = React.useState<PublicPropertyReviewDto[]>([]);
  const [pagination, setPagination] = React.useState<PaginationMeta | null>(null);

  const [ratingFilter, setRatingFilter] = React.useState<"ALL" | 5 | 4 | 3 | 2 | 1>("ALL");
  const [sort, setSort] = React.useState<PublicReviewSortOption>("recent");
  const [page, setPage] = React.useState<number>(1);

  const [isInitialLoading, setIsInitialLoading] = React.useState<boolean>(true);
  const [isListLoading, setIsListLoading] = React.useState<boolean>(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [refreshTick, setRefreshTick] = React.useState<number>(0);

  // Load summary & eligibility on property change
  React.useEffect(() => {
    let active = true;
    async function loadMeta() {
      const [sumRes, eligRes] = await Promise.all([
        initialSummary
          ? Promise.resolve(null)
          : publicPropertyService.getPropertyRatingSummary(propertyId),
        publicPropertyService.getReviewEligibility(propertySlug),
      ]);
      if (!active) return;

      if (sumRes) {
        if (!sumRes.success) {
          setErrorMessage(sumRes.error.message);
          setRequestId(sumRes.requestId);
        } else {
          setSummary(sumRes.data);
        }
      }
      if (eligRes.success) {
        setEligibility(eligRes.data);
      }
    }
    void loadMeta();
    return () => {
      active = false;
    };
  }, [initialSummary, propertyId, propertySlug, refreshTick]);

  // Load review list whenever filter, sort, page, or propertyId changes
  React.useEffect(() => {
    let active = true;
    async function loadReviews() {
      const res = await publicPropertyService.listPropertyReviews({
        propertyId,
        rating: ratingFilter === "ALL" ? undefined : ratingFilter,
        sort,
        page,
        pageSize: PAGE_SIZE,
      });
      if (!active) return;

      if (!res.success) {
        setErrorMessage(res.error.message);
        setRequestId(res.requestId);
        setIsInitialLoading(false);
        setIsListLoading(false);
        return;
      }

      setErrorMessage(null);
      setReviews((prev) => (page === 1 ? res.data : [...prev, ...res.data]));
      setPagination(res.meta?.pagination ?? null);
      setRequestId(res.requestId);
      setIsInitialLoading(false);
      setIsListLoading(false);
    }
    void loadReviews();
    return () => {
      active = false;
    };
  }, [propertyId, ratingFilter, sort, page, refreshTick]);

  const handleFilterChange = (nextFilter: "ALL" | 5 | 4 | 3 | 2 | 1) => {
    if (nextFilter === ratingFilter) return;
    setIsListLoading(true);
    setPage(1);
    setRatingFilter(nextFilter);
  };

  const handleSortChange = (nextSort: PublicReviewSortOption) => {
    if (nextSort === sort) return;
    setIsListLoading(true);
    setPage(1);
    setSort(nextSort);
  };

  const handleReset = () => {
    setIsListLoading(true);
    setPage(1);
    setRatingFilter("ALL");
    setSort("recent");
  };

  const handleLoadMore = () => {
    if (!pagination?.hasNextPage || isListLoading) return;
    setIsListLoading(true);
    setPage((p) => p + 1);
  };

  if (isInitialLoading && !summary) {
    return (
      <section id="reviews" aria-label="Property ratings and reviews">
        <CardSkeleton />
      </section>
    );
  }

  if (errorMessage && !summary) {
    return (
      <section id="reviews" aria-label="Property ratings and reviews">
        <ErrorState
          message={errorMessage}
          requestId={requestId}
          onRetry={() => {
            setErrorMessage(null);
            setIsInitialLoading(true);
            setRefreshTick((t) => t + 1);
          }}
        />
      </section>
    );
  }

  const totalReviews = summary?.totalReviews ?? 0;
  const averageRating = summary?.averageRating ?? null;
  const breakdown = summary?.breakdown ?? [];
  const highlights = summary?.highlights ?? [];
  const hasFiltersActive = ratingFilter !== "ALL" || sort !== "recent";
  const matchingCount = pagination?.totalItems ?? reviews.length;

  return (
    <section
      id="reviews"
      aria-labelledby="property-reviews-heading"
      className="scroll-mt-24 space-y-6"
    >
      <Card>
        <CardHeader className="border-b border-border/80">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle
                  as="h2"
                  id="property-reviews-heading"
                  className="text-xl sm:text-2xl"
                >
                  Resident ratings &amp; reviews
                </CardTitle>
                <Badge variant="neutral">Illustrative Demo Content</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Sample resident feedback for {propertyName}. Average scores and counts are
                computed strictly from published demo review records.
              </p>
            </div>

            {eligibility && (
              <Button variant="outline" size="sm" asChild className="shrink-0">
                <Link href={eligibility.loginHref}>
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Sign in to Review
                </Link>
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          {/* Rating Summary & Breakdown + Review Entry Guidance */}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(280px,1fr)]">
            {totalReviews === 0 || averageRating === null ? (
              <div className="flex flex-col justify-center rounded-[16px] border border-border bg-muted/25 p-6">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-secondary text-primary">
                    <MessageSquare className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-foreground sm:text-lg">
                      No reviews yet
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      This property does not have published reviews yet. StayNest never
                      displays fabricated star ratings when review records are empty.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid gap-5 rounded-[16px] border border-border bg-muted/20 p-5 sm:grid-cols-[auto_1fr] sm:items-center">
                <div className="space-y-2 border-b border-border pb-4 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-6">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Overall rating
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="staynest-money text-4xl font-extrabold text-foreground">
                      {averageRating.toFixed(1)}
                    </span>
                    <span className="text-sm font-semibold text-muted-foreground">/ 5</span>
                  </div>
                  <StarRating
                    rating={averageRating}
                    size="md"
                    label={`Average rating ${averageRating.toFixed(1)} out of 5 based on ${totalReviews} reviews`}
                  />
                  <p className="text-xs font-medium text-muted-foreground">
                    Based on {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
                  </p>
                </div>

                <div className="space-y-2" aria-label="Rating breakdown from 5 stars to 1 star">
                  {breakdown.map((row) => {
                    const isSelected = ratingFilter === row.stars;
                    return (
                      <button
                        key={row.stars}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() =>
                          handleFilterChange(isSelected ? "ALL" : row.stars)
                        }
                        className={cn(
                          "flex min-h-[38px] w-full items-center gap-3 rounded-[8px] px-2 py-1.5 text-left text-xs transition-colors staynest-focus cursor-pointer",
                          isSelected
                            ? "bg-secondary text-primary font-bold"
                            : "hover:bg-muted/70 text-foreground/85",
                        )}
                      >
                        <span className="inline-flex w-12 shrink-0 items-center gap-1 font-semibold staynest-money">
                          {row.stars}
                          <Star
                            className="h-3.5 w-3.5 fill-amber-400 text-amber-500"
                            aria-hidden="true"
                          />
                        </span>
                        <span className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-border/80">
                          <span
                            className="block h-full rounded-full bg-primary transition-all"
                            style={{ width: `${row.percentage}%` }}
                          />
                        </span>
                        <span className="w-8 shrink-0 text-right staynest-money text-muted-foreground">
                          {row.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Review Submission Entry & Moderation Disclosure */}
            <div className="flex flex-col justify-between gap-4 rounded-[16px] border border-primary/20 bg-secondary/45 p-5">
              <div className="space-y-2">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-primary">
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                  Resident Review Submission
                </p>
                <p className="text-sm font-bold text-foreground">
                  Sign in as a verified resident to review your stay
                </p>
                <p className="text-xs leading-relaxed text-foreground/85">
                  {eligibility?.message ??
                    "Only authenticated residents with a completed stay at this property can submit one moderated review (status: Pending Review)."}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="rounded-full border border-border bg-card px-3 py-1 text-[11px] font-semibold text-muted-foreground">
                  Moderation status on submit: Pending Review
                </span>
                <Button variant="primary" size="sm" asChild>
                  <Link href={eligibility?.loginHref ?? "/login"}>
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Sign in to Write a Review
                  </Link>
                </Button>
              </div>
            </div>
          </div>

          {/* Review Highlights (only when reviews exist and highlights exist) */}
          {highlights.length > 0 && (
            <div className="space-y-2.5 rounded-[14px] border border-border bg-muted/20 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Highlights from sample reviews
              </p>
              <div className="flex flex-wrap gap-2">
                {highlights.map((highlight) => (
                  <span
                    key={highlight}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground"
                  >
                    {highlight}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Review Filters, Sort & List (shown when property has reviews) */}
          {totalReviews > 0 && (
            <div className="space-y-5 border-t border-border pt-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Filter reviews by star rating"
                >
                  {RATING_FILTER_OPTIONS.map((opt) => {
                    const active = ratingFilter === opt.value;
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleFilterChange(opt.value)}
                        className={cn(
                          "min-h-[44px] rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors staynest-focus cursor-pointer",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-foreground hover:bg-muted",
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {hasFiltersActive && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleReset}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Reset
                    </Button>
                  )}

                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                      <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                      Sort
                    </span>
                    <div className="w-[175px]">
                      <Select
                        value={sort}
                        onValueChange={(val) => {
                          if (val) handleSortChange(val as PublicReviewSortOption);
                        }}
                      >
                        <SelectTrigger aria-label="Sort reviews" className="min-h-[44px] text-sm">
                          <SelectValue placeholder="Most recent" />
                        </SelectTrigger>
                        <SelectContent>
                          {SORT_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
                <p className="staynest-money font-semibold text-foreground">
                  {matchingCount === 0
                    ? "0 matching reviews"
                    : `Showing ${reviews.length} of ${matchingCount} matching ${matchingCount === 1 ? "review" : "reviews"}`}
                </p>
                <p className="inline-flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Verified badges indicate sample stays marked verified in demo data.
                </p>
              </div>

              {reviews.length === 0 ? (
                <EmptyState
                  title={
                    ratingFilter === "ALL"
                      ? "No reviews match your criteria"
                      : `No ${ratingFilter}-star reviews for ${propertyName}`
                  }
                  description="Clear the active rating filter to browse all available sample reviews for this property."
                  action={
                    <Button variant="primary" onClick={handleReset}>
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Show All Reviews
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    {reviews.map((review) => (
                      <article
                        key={review.id}
                        className="flex min-w-0 flex-col justify-between gap-4 rounded-[16px] border border-border bg-card p-5 staynest-shadow-card"
                      >
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-foreground">
                                  {review.reviewerDisplayName}
                                </span>
                                {review.isVerifiedStay && (
                                  <Badge variant="lime" className="gap-1">
                                    <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                                    Verified stay
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground">
                                {formatDateLabel(review.reviewDate)}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 rounded-full border border-border bg-muted/35 px-2.5 py-1">
                              <StarRating rating={review.rating} />
                              <span className="staynest-money text-xs font-bold text-foreground">
                                {review.rating}.0
                              </span>
                            </div>
                          </div>

                          {review.title && (
                            <h3 className="text-sm font-bold text-foreground sm:text-base break-words">
                              {review.title}
                            </h3>
                          )}

                          <p className="text-xs leading-relaxed text-foreground/85 sm:text-sm break-words">
                            {review.comment}
                          </p>
                        </div>

                        {review.categoryRatings && (
                          <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
                            {review.categoryRatings.cleanliness !== undefined && (
                              <span className="rounded-md border border-border bg-muted/30 px-2 py-0.5 text-[11px] font-medium text-muted-foreground staynest-money">
                                Cleanliness: {review.categoryRatings.cleanliness}/5
                              </span>
                            )}
                            {review.categoryRatings.facilities !== undefined && (
                              <span className="rounded-md border border-border bg-muted/30 px-2 py-0.5 text-[11px] font-medium text-muted-foreground staynest-money">
                                Facilities: {review.categoryRatings.facilities}/5
                              </span>
                            )}
                            {review.categoryRatings.location !== undefined && (
                              <span className="rounded-md border border-border bg-muted/30 px-2 py-0.5 text-[11px] font-medium text-muted-foreground staynest-money">
                                Location: {review.categoryRatings.location}/5
                              </span>
                            )}
                            {review.categoryRatings.valueForMoney !== undefined && (
                              <span className="rounded-md border border-border bg-muted/30 px-2 py-0.5 text-[11px] font-medium text-muted-foreground staynest-money">
                                Value: {review.categoryRatings.valueForMoney}/5
                              </span>
                            )}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>

                  {pagination?.hasNextPage && (
                    <div className="flex justify-center pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleLoadMore}
                        isLoading={isListLoading}
                        disabled={isListLoading}
                      >
                        {isListLoading ? "Loading reviews..." : "Load more reviews"}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
