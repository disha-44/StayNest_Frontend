import type { Metadata } from "next";
import { HouseRulesView } from "@/components/public/house-rules-view";
import { buildPublicMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildPublicMetadata({
  title: "Sample House Rules",
  description:
    "Review how configurable house rules, visitor policies, quiet hours, and facility guidelines work across StayNest demo residences.",
  canonicalPath: "/rules",
});

export default function HouseRulesPage() {
  return <HouseRulesView />;
}
