import type { Metadata } from "next";
import { PolicyPageView } from "@/components/public/policy-page-view";
import { buildPublicMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildPublicMetadata({
  title: "Terms & Conditions (Draft)",
  description:
    "Illustrative draft Terms & Conditions pending legal review, distinguishing StayNest platform tools from property operator stay agreements.",
  canonicalPath: "/terms",
});

export default function TermsPage() {
  return <PolicyPageView slug="terms" />;
}
