import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { StaffWorkspace } from "@/components/owner/staff-workspace";

export default function OwnerStaffPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <StaffWorkspace />
    </Suspense>
  );
}
