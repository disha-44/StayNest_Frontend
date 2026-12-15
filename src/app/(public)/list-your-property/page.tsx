import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton, Skeleton } from "@/components/feedback/skeleton";
import { ListPropertyPageView } from "@/components/public/list-property-page-view";
import { buildPublicMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildPublicMetadata({
  title: "List Your Property",
  description:
    "Submit a PG, student hostel, or co-living property listing enquiry to connect with the StayNest team (demo lead workflow).",
  canonicalPath: "/list-your-property",
});

function ListPropertyFallback() {
  return (
    <div
      className="space-y-8"
      aria-busy="true"
      aria-label="Loading List Your Property page"
    >
      <Skeleton className="h-64 w-full rounded-[24px]" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
      <Skeleton className="h-96 w-full rounded-[20px]" />
    </div>
  );
}

export default function ListYourPropertyPage() {
  return (
    <Suspense fallback={<ListPropertyFallback />}>
      <ListPropertyPageView />
    </Suspense>
  );
}
