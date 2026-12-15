import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton, Skeleton } from "@/components/feedback/skeleton";
import { ContactPageView } from "@/components/public/contact-page-view";
import { buildPublicMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildPublicMetadata({
  title: "Contact",
  description:
    "Reach the StayNest demo desk for questions about PG listings, room categories, or platform walkthrough feedback.",
  canonicalPath: "/contact",
});

function ContactPageFallback() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading Contact page">
      <Skeleton className="h-36 w-full rounded-[20px]" />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<ContactPageFallback />}>
      <ContactPageView />
    </Suspense>
  );
}
