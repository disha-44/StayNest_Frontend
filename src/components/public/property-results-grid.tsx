import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { PropertyEmptyState } from "@/components/public/property-empty-state";
import { PublicPropertyCard } from "@/components/public/public-property-card";
import type { PublicAmenityDto, PublicFeaturedPropertyDto } from "@/types/entities";

export interface PropertyResultsGridProps {
  properties: PublicFeaturedPropertyDto[];
  amenities: PublicAmenityDto[];
  moveInDate?: string;
  isLoading: boolean;
  errorMessage: string | null;
  requestId?: string;
  onRetry: () => void;
  onClearFilters: () => void;
}

export function PropertyResultsGrid({
  properties,
  amenities,
  moveInDate,
  isLoading,
  errorMessage,
  requestId,
  onRetry,
  onClearFilters,
}: PropertyResultsGridProps) {
  if (errorMessage) {
    return (
      <ErrorState
        message={errorMessage}
        requestId={requestId}
        onRetry={onRetry}
      />
    );
  }

  if (isLoading) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading properties"
        className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
      >
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (properties.length === 0) {
    return <PropertyEmptyState onClearFilters={onClearFilters} />;
  }

  const amenityMap = Object.fromEntries(amenities.map((a) => [a.code, a]));

  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {properties.map((property) => (
        <PublicPropertyCard
          key={property.id}
          property={property}
          amenityMap={amenityMap}
          moveInDate={moveInDate}
        />
      ))}
    </div>
  );
}
