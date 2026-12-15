import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { ResidentProfileView } from "@/components/resident/resident-profile-view";
import { buildNoIndexMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildNoIndexMetadata(
  "My Profile",
  "Private StayNest resident profile and contact settings.",
);

export default function ResidentProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <ResidentProfileView />
    </Suspense>
  );
}
