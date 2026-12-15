import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { ResidentStayView } from "@/components/resident/resident-stay-view";
import { buildNoIndexMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildNoIndexMetadata(
  "My Stay",
  "Private StayNest resident stay, room, and tariff overview.",
);

export default function ResidentStayPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <ResidentStayView />
    </Suspense>
  );
}
