import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { ServicesWorkspace } from "@/components/owner/services-workspace";

export default function OwnerServicesPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <ServicesWorkspace />
    </Suspense>
  );
}
