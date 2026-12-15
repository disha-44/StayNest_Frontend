import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { ReportsWorkspace } from "@/components/owner/reports-workspace";

export default function OwnerReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <ReportsWorkspace />
    </Suspense>
  );
}
