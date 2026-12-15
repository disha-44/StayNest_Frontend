import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { ResidentNoticesView } from "@/components/resident/resident-notices-view";
import { buildNoIndexMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildNoIndexMetadata(
  "Notices & Property Info",
  "Private StayNest residence guidelines, facilities, and announcements.",
);

export default function ResidentNoticesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <ResidentNoticesView />
    </Suspense>
  );
}
