import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton, Skeleton } from "@/components/feedback/skeleton";
import { PropertyDetailView } from "@/components/public/property-detail-view";
import { JsonLdScript } from "@/components/shared/json-ld";
import {
  buildBreadcrumbJsonLd,
  buildNoIndexMetadata,
  buildPropertyAccommodationJsonLd,
  buildPublicMetadata,
} from "@/lib/config/seo";
import { formatWholeMoney } from "@/lib/utils/format";
import { getCachedPropertyBySlug } from "@/lib/seo/cached-public-data";

interface PropertyDetailsPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PropertyDetailsPageProps): Promise<Metadata> {
  const { slug } = await params;
  const res = await getCachedPropertyBySlug(slug);

  if (!res.success) {
    return buildNoIndexMetadata(
      "Property Not Found",
      "The requested accommodation listing could not be found on StayNest.",
    );
  }

  const property = res.data;
  const startingRentText = formatWholeMoney(property.startingMonthlyRent, property.currency);
  const customMetaTitle = property.seo?.metaTitle?.trim();
  const title =
    customMetaTitle ||
    `${property.name} — ${property.accommodationTypeLabel} in ${property.locality}, ${property.city}`;
  const description =
    property.seo?.metaDescription?.trim() ||
    `${property.shortSummary} Configured ${property.propertyTypeLabel} with starting rent from ${startingRentText}/month. Availability confirmed directly on inquiry.`;

  return buildPublicMetadata({
    title,
    description,
    canonicalPath: `/properties/${property.slug}`,
    absoluteTitle: Boolean(customMetaTitle && customMetaTitle.includes("StayNest")),
    noIndex: Boolean(property.seo?.noIndex),
    ogTitle: property.seo?.ogTitle?.trim() || undefined,
    ogDescription: property.seo?.ogDescription?.trim() || undefined,
    imagePath: property.seo?.ogImageSrc?.trim() || property.coverImage.src,
    imageAlt: property.coverImage.alt,
  });
}

async function PropertyDetailStructuredData({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const res = await getCachedPropertyBySlug(slug);
  if (!res.success) return null;

  const property = res.data;
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Explore PGs", path: "/properties" },
    { name: property.name, path: `/properties/${property.slug}` },
  ]);
  const accommodation = buildPropertyAccommodationJsonLd(property);

  return (
    <>
      <JsonLdScript data={breadcrumb} />
      <JsonLdScript data={accommodation} />
    </>
  );
}

function PropertyDetailFallback() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading property details">
      <Skeleton className="h-24 w-full rounded-[20px]" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(340px,1fr)]">
        <Skeleton className="aspect-[16/10] w-full rounded-[20px]" />
        <CardSkeleton />
      </div>
      <CardSkeleton />
    </div>
  );
}

export default function PropertyDetailsPage({ params }: PropertyDetailsPageProps) {
  return (
    <>
      <Suspense fallback={null}>
        <PropertyDetailStructuredData params={params} />
      </Suspense>
      <Suspense fallback={<PropertyDetailFallback />}>
        <PropertyDetailView />
      </Suspense>
    </>
  );
}
