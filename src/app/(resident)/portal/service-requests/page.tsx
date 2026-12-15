import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { ResidentServiceRequestsView } from "@/components/resident/resident-service-requests-view";
import { buildNoIndexMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildNoIndexMetadata(
  "Service Requests",
  "Private StayNest resident maintenance and support tickets.",
);

export default function ResidentServiceRequestsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <ResidentServiceRequestsView />
    </Suspense>
  );
}
