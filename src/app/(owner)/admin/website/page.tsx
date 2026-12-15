import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { WebsiteWorkspace } from "@/components/owner/website-workspace";
import { buildNoIndexMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildNoIndexMetadata(
  "Website & CMS Management",
  "Manage StayNest homepage presentation, public property descriptions, room categories, approved gallery media, SEO metadata, and publishing workflows.",
);

export default function OwnerWebsitePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <CardSkeleton />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
          <CardSkeleton />
        </div>
      }
    >
      <WebsiteWorkspace />
    </Suspense>
  );
}
