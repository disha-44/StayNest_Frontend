import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { BookingsWorkspace } from "@/components/owner/bookings-workspace";

export default function OwnerBookingsPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <BookingsWorkspace />
    </Suspense>
  );
}
