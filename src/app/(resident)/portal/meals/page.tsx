import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { ResidentMealsView } from "@/components/resident/resident-meals-view";
import { buildNoIndexMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildNoIndexMetadata(
  "Meals & Subscriptions",
  "Private StayNest resident weekly dining menu and meal plans.",
);

export default function ResidentMealsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <ResidentMealsView />
    </Suspense>
  );
}
