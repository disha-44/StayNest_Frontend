import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton, Skeleton } from "@/components/feedback/skeleton";
import { PropertyListingView } from "@/components/public/property-listing-view";
import { buildPublicMetadata } from "@/lib/config/seo";
import { getCachedListingInitialData } from "@/lib/seo/cached-public-data";

export const metadata: Metadata = buildPublicMetadata({
  title: "Explore PGs, Hostels & Co-Living Properties",
  description:
    "Search and filter StayNest PGs, student hostels, and co-living spaces by locality, monthly budget, accommodation type, sharing setup, cooling, and move-in timeframe.",
  canonicalPath: "/properties",
});

function PropertyListingFallback() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading property listing">
      <Skeleton className="h-24 w-full rounded-[20px]" />
      <Skeleton className="h-44 w-full rounded-[20px]" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </div>
  );
}

export default async function PropertiesPage() {
  const { filterRes, listRes } = await getCachedListingInitialData();

  return (
    <Suspense fallback={<PropertyListingFallback />}>
      <PropertyListingView
        initialFilterOptions={filterRes.success ? filterRes.data : undefined}
        initialProperties={listRes.success ? listRes.data : undefined}
        initialPagination={listRes.success ? listRes.meta?.pagination : undefined}
      />
    </Suspense>
  );
}
