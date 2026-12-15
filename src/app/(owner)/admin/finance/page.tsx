import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { FinanceWorkspace } from "@/components/owner/finance-workspace";

export default function OwnerFinancePage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <FinanceWorkspace />
    </Suspense>
  );
}
