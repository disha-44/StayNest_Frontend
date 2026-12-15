import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { ResidentPaymentsView } from "@/components/resident/resident-payments-view";
import { buildNoIndexMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildNoIndexMetadata(
  "Payments & History",
  "Private StayNest resident rent and payment history.",
);

export default function ResidentPaymentsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <ResidentPaymentsView />
    </Suspense>
  );
}
