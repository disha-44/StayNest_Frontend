import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { RoomsInventoryWorkspace } from "@/components/owner/rooms-inventory-workspace";

export default function OwnerRoomsInventoryPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <RoomsInventoryWorkspace />
    </Suspense>
  );
}
