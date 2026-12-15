import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { SettingsWorkspace } from "@/components/owner/settings-workspace";

export default function OwnerSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <SettingsWorkspace />
    </Suspense>
  );
}
