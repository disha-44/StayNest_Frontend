import type { Metadata } from "next";
import { PublicHomepageView } from "@/components/public/public-homepage-view";
import { JsonLdScript } from "@/components/shared/json-ld";
import {
  buildPublicMetadata,
  buildStayNestHomeGraphJsonLd,
  siteSeoConfig,
} from "@/lib/config/seo";
import { getCachedHomepageData } from "@/lib/seo/cached-public-data";

export const metadata: Metadata = buildPublicMetadata({
  title: siteSeoConfig.defaultTitle,
  absoluteTitle: true,
  description: siteSeoConfig.defaultDescription,
  canonicalPath: "/",
});

export default async function PublicHomePage() {
  const { contentRes, filterRes, featuredRes, amenitiesRes } =
    await getCachedHomepageData();

  if (!contentRes.success || !featuredRes.success || !filterRes.success) {
    return null;
  }

  const homepageContent = contentRes.data;
  const featuredProperties = featuredRes.data;
  const filterOptions = filterRes.data;
  const amenities = amenitiesRes.success ? amenitiesRes.data : [];

  return (
    <>
      <JsonLdScript data={buildStayNestHomeGraphJsonLd()} />
      <PublicHomepageView
        initialContent={homepageContent}
        initialFeaturedProperties={featuredProperties}
        initialFilterOptions={filterOptions}
        initialAmenities={amenities}
      />
    </>
  );
}
