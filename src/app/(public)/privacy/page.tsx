import type { Metadata } from "next";
import { PolicyPageView } from "@/components/public/policy-page-view";
import { buildPublicMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildPublicMetadata({
  title: "Privacy Policy (Draft)",
  description:
    "Illustrative draft Privacy Policy pending legal review, explaining intended StayNest data categories vs. current browser demo behavior.",
  canonicalPath: "/privacy",
});

export default function PrivacyPage() {
  return <PolicyPageView slug="privacy" />;
}
