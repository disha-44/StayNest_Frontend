import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { InventoryWorkspace } from "@/components/owner/inventory-workspace";

export default function OwnerInventoryPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <InventoryWorkspace />
    </Suspense>
  );
}
