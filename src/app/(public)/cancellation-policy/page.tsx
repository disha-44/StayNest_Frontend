import type { Metadata } from "next";
import { PolicyPageView } from "@/components/public/policy-page-view";
import { buildPublicMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildPublicMetadata({
  title: "Cancellation & Refund Policy (Draft)",
  description:
    "Illustrative draft Cancellation & Refund Policy pending legal approval, covering inquiry withdrawal, visit rescheduling, and property-specific terms.",
  canonicalPath: "/cancellation-policy",
});

export default function CancellationPolicyPage() {
  return <PolicyPageView slug="cancellation-policy" />;
}
