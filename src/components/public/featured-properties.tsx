import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { PublicPropertyCard } from "@/components/public/public-property-card";
import { Button } from "@/components/ui/button";
import type { PublicAmenityDto, PublicFeaturedPropertyDto } from "@/types/entities";

export interface FeaturedPropertiesProps {
  properties: PublicFeaturedPropertyDto[];
  amenities: PublicAmenityDto[];
  isLoading?: boolean;
  errorMessage?: string | null;
  requestId?: string;
  onRetry?: () => void;
}

export function FeaturedProperties({
  properties,
  amenities,
  isLoading = false,
  errorMessage = null,
  requestId,
  onRetry,
}: FeaturedPropertiesProps) {
  const amenityMap = Object.fromEntries(amenities.map((item) => [item.code, item]));

  return (
    <section aria-labelledby="featured-properties-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">
            FEATURED ACCOMMODATIONS
          </p>
          <h2
            id="featured-properties-heading"
            className="mt-1.5 text-2xl font-extrabold text-foreground sm:text-3xl"
          >
            Explore spaces built for comfortable stays
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Browse sample PGs, student hostels, and co-living suites. Photographs illustrate
            room setup and do not represent live bed availability.
          </p>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link href="/properties">
            View all properties
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      {errorMessage ? (
        <ErrorState
          message={errorMessage}
          requestId={requestId}
          onRetry={onRetry}
        />
      ) : isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : properties.length === 0 ? (
        <EmptyState
          title="No featured properties available"
          description="Featured properties will appear here once published."
          action={
            <Button variant="outline" asChild>
              <Link href="/properties">Browse all listings</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {properties.map((property) => (
            <PublicPropertyCard
              key={property.id}
              property={property}
              amenityMap={amenityMap}
            />
          ))}
        </div>
      )}
    </section>
  );
}
