import type { MetadataRoute } from "next";
import { toAbsoluteUrl } from "@/lib/config/seo";
import { getCachedSitemapEntries } from "@/lib/seo/cached-public-data";

const STATIC_PUBLIC_ROUTES: string[] = [
  "/",
  "/properties",
  "/about",
  "/contact",
  "/faq",
  "/rules",
  "/menu",
  "/list-your-property",
  "/terms",
  "/privacy",
  "/cancellation-policy",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const uniquePaths = new Set<string>(STATIC_PUBLIC_ROUTES);
  const properties = await getCachedSitemapEntries();

  for (const property of properties) {
    uniquePaths.add(`/properties/${property.slug}`);
    for (const roomCategory of property.roomCategories) {
      uniquePaths.add(`/properties/${property.slug}/rooms/${roomCategory.slug}`);
    }
  }

  return Array.from(uniquePaths).map((path) => ({
    url: toAbsoluteUrl(path),
  }));
}
