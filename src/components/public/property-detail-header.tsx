import Link from "next/link";
import { ArrowLeft, Calendar, ChevronRight, MapPin, MessageSquare } from "lucide-react";
import { StarRating } from "@/components/public/star-rating";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateLabel, formatWholeMoney } from "@/lib/utils/format";
import { buildPropertiesListingContextUrl } from "@/lib/validations/public-search";
import type {
  PublicPropertyDetailDto,
  PublicPropertyRatingSummaryDto,
} from "@/types/entities";

export interface PropertyDetailHeaderProps {
  property: PublicPropertyDetailDto;
  ratingSummary?: PublicPropertyRatingSummaryDto | null;
  moveInDate?: string;
}

export function PropertyDetailHeader({
  property,
  ratingSummary,
  moveInDate,
}: PropertyDetailHeaderProps) {
  const propertiesHref = buildPropertiesListingContextUrl(moveInDate);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground sm:text-sm">
          <Link href="/" className="hover:text-primary staynest-focus rounded px-1 py-0.5">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <Link
            href={propertiesHref}
            className="hover:text-primary staynest-focus rounded px-1 py-0.5"
          >
            Explore PGs
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-foreground" aria-current="page">
            {property.name}
          </span>
        </nav>

        <Button variant="ghost" size="sm" asChild>
          <Link href={propertiesHref}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Properties
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="lime">{property.accommodationTypeLabel}</Badge>
            <Badge variant="lilac">{property.propertyTypeLabel}</Badge>
            <Badge variant="neutral">Demo Listing</Badge>
            {moveInDate && (
              <Badge variant="info" className="gap-1">
                <Calendar className="h-3 w-3" aria-hidden="true" />
                Move-in: {formatDateLabel(moveInDate)}
              </Badge>
            )}
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {property.name}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                {property.locality}, {property.city}
              </span>
            </p>

            {ratingSummary && (
              <a
                href="#reviews"
                className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-secondary/50 staynest-focus"
              >
                {ratingSummary.totalReviews > 0 && ratingSummary.averageRating !== null ? (
                  <>
                    <StarRating rating={ratingSummary.averageRating} />
                    <span className="staynest-money font-bold">
                      {ratingSummary.averageRating.toFixed(1)}
                    </span>
                    <span className="text-primary underline-offset-2 hover:underline">
                      Read all {ratingSummary.totalReviews}{" "}
                      {ratingSummary.totalReviews === 1 ? "review" : "reviews"}
                    </span>
                  </>
                ) : (
                  <>
                    <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    <span className="text-muted-foreground">No reviews yet</span>
                  </>
                )}
              </a>
            )}
          </div>
        </div>

        <div className="rounded-[16px] border border-border bg-card px-5 py-3.5 staynest-shadow-card">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Starting monthly rent
          </span>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <strong className="staynest-money text-2xl font-extrabold text-foreground sm:text-3xl">
              {formatWholeMoney(property.startingMonthlyRent)}
            </strong>
            <span className="text-xs font-medium text-muted-foreground">
              /{" "}
              {property.pricingBreakdown.billingIntervalLabel
                .toLowerCase()
                .replace(/^monthly/, "month")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
