import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { MealsWorkspace } from "@/components/owner/meals-workspace";

export default function OwnerMealsPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <MealsWorkspace />
    </Suspense>
  );
}
