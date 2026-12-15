import type { Metadata } from "next";
import { AboutPageView } from "@/components/public/about-page-view";
import { buildPublicMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildPublicMetadata({
  title: "About StayNest",
  description:
    "Learn about StayNest, its structured approach to PG, hostel, and co-living discovery, and its multi-portal operations workflow.",
  canonicalPath: "/about",
});

export default function AboutPage() {
  return <AboutPageView />;
}
