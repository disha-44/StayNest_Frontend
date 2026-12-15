import type { Metadata } from "next";
import { FaqPageView } from "@/components/public/faq-page-view";
import { JsonLdScript } from "@/components/shared/json-ld";
import { buildFaqJsonLd, buildPublicMetadata } from "@/lib/config/seo";
import { getCachedFaqData } from "@/lib/seo/cached-public-data";

export const metadata: Metadata = buildPublicMetadata({
  title: "Frequently Asked Questions",
  description:
    "Browse StayNest answers on finding a PG, room types, rent & deposits, meals, inquiries, visits, and availability confirmation.",
  canonicalPath: "/faq",
});

export default async function FaqPage() {
  const faqRes = await getCachedFaqData();

  return (
    <>
      {faqRes.success && <JsonLdScript data={buildFaqJsonLd(faqRes.data)} />}
      <FaqPageView />
    </>
  );
}
