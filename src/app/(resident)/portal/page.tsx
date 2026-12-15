import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { ResidentDashboardView } from "@/components/resident/resident-dashboard-view";
import { buildNoIndexMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildNoIndexMetadata(
  "Resident Dashboard",
  "Private StayNest resident portal dashboard.",
);

export default function ResidentPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <CardSkeleton />
          <div className="grid gap-5 md:grid-cols-2">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        </div>
      }
    >
      <ResidentDashboardView />
    </Suspense>
  );
}
