"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, SearchX } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton, Skeleton } from "@/components/feedback/skeleton";
import { PropertyDetailHeader } from "@/components/public/property-detail-header";
import { PropertyGallery } from "@/components/public/property-gallery";
import { PropertyLocationCard } from "@/components/public/property-location-card";
import { PropertyOverview } from "@/components/public/property-overview";
import { PropertyPolicies } from "@/components/public/property-policies";
import { PropertyPricingCard } from "@/components/public/property-pricing-card";
import { PropertyReviewsSection } from "@/components/public/property-reviews-section";
import { PropertyRoomCategories } from "@/components/public/property-room-categories";
import { Button } from "@/components/ui/button";
import { sanitizeUpcomingIsoDate } from "@/lib/validations/public-search";
import { publicContentService } from "@/mock/services/public-content.service";
import { publicPropertyService } from "@/mock/services/public-property.service";
import type {
  PublicAmenityDto,
  PublicPropertyDetailDto,
  PublicPropertyRatingSummaryDto,
} from "@/types/entities";

export function PropertyDetailView() {
  const params = useParams<{ slug?: string | string[] }>();
  const searchParams = useSearchParams();
  const slug = Array.isArray(params?.slug) ? params.slug[0] ?? "" : params?.slug ?? "";
  const moveInDate = sanitizeUpcomingIsoDate(searchParams?.get("moveInDate"));

  const [property, setProperty] = React.useState<PublicPropertyDetailDto | null>(null);
  const [ratingSummary, setRatingSummary] =
    React.useState<PublicPropertyRatingSummaryDto | null>(null);
  const [amenities, setAmenities] = React.useState<PublicAmenityDto[]>([]);
  const [notFoundError, setNotFoundError] = React.useState<boolean>(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [refreshTick, setRefreshTick] = React.useState<number>(0);

  const retryLoad = () => {
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshTick((t) => t + 1);
  };

  React.useEffect(() => {
    if (!slug) return;
    let active = true;

    async function loadPropertyDetail() {
      const [propRes, amenityRes] = await Promise.all([
        publicPropertyService.getPropertyBySlug(slug),
        publicContentService.listPublicAmenities(),
      ]);

      if (!active) return;

      if (!propRes.success) {
        setRequestId(propRes.requestId);
        if (propRes.error.status === 404) {
          setNotFoundError(true);
          setErrorMessage(null);
        } else {
          setErrorMessage(propRes.error.message);
        }
        setIsLoading(false);
        return;
      }

      const summaryRes = await publicPropertyService.getPropertyRatingSummary(propRes.data.id);
      if (!active) return;

      setNotFoundError(false);
      setErrorMessage(null);
      setProperty(propRes.data);
      setRatingSummary(summaryRes.success ? summaryRes.data : null);
      setRequestId(propRes.requestId);
      if (propRes.data.seo?.metaTitle) {
        document.title = `${propRes.data.seo.metaTitle} | StayNest`;
      }
      if (amenityRes.success) {
        setAmenities(amenityRes.data);
      }
      setIsLoading(false);
    }

    void loadPropertyDetail();
    return () => {
      active = false;
    };
  }, [slug, refreshTick]);

  if (isLoading) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading property details">
        <Skeleton className="h-24 w-full rounded-[20px]" />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)]">
          <Skeleton className="aspect-[16/10] w-full rounded-[20px]" />
          <CardSkeleton />
        </div>
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (errorMessage) {
    return (
      <ErrorState
        message={errorMessage}
        requestId={requestId}
        onRetry={retryLoad}
      />
    );
  }

  if (notFoundError || !property) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <EmptyState
          headingAs="h1"
          icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
          title="Property not found"
          description="We could not find an accommodation matching this link. It may have been removed or the URL may be incorrect."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button variant="primary" asChild>
                <Link href="/properties">
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back to Properties
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/">Go to Homepage</Link>
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Section A: Breadcrumb & Property Heading */}
      <PropertyDetailHeader
        property={property}
        ratingSummary={ratingSummary}
        moveInDate={moveInDate}
      />

      {/* Section B: Balanced Two-Column Gallery (~63%) & Pricing/Inquiry Panel (~37%) */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(340px,1fr)] lg:gap-8">
        <div className="min-w-0">
          <PropertyGallery key={property.slug} propertyName={property.name} images={property.gallery} />
        </div>

        <div className="min-w-0">
          <PropertyPricingCard property={property} moveInDate={moveInDate} />
        </div>
      </div>

      {/* Section C: Full-Width Property Information Sections */}
      <div className="space-y-6 sm:space-y-8">
        <PropertyOverview property={property} amenities={amenities} />

        <PropertyRoomCategories
          propertySlug={property.slug}
          roomCategories={property.roomCategories}
          amenities={amenities}
          moveInDate={moveInDate}
        />

        <PropertyPolicies rules={property.houseRules} />

        <PropertyLocationCard
          propertyName={property.name}
          locality={property.locality}
          city={property.city}
          publicAddressNote={property.publicAddressNote}
        />

        <PropertyReviewsSection
          key={property.id}
          propertyId={property.id}
          propertySlug={property.slug}
          propertyName={property.name}
          initialSummary={ratingSummary}
        />
      </div>
    </div>
  );
}
