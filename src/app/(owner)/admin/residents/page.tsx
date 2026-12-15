import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { ResidentsWorkspace } from "@/components/owner/residents-workspace";

export default function OwnerResidentsPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <ResidentsWorkspace />
    </Suspense>
  );
}
