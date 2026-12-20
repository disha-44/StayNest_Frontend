import type { Metadata } from "next";
import { appConfig } from "@/lib/config/env";
import type { PublicFaqPageDto, PublicPropertyDetailDto } from "@/types/entities";

const PRODUCTION_FALLBACK_SITE_URL = "https://staynest.example";
const DEV_FALLBACK_SITE_URL = "http://localhost:3000";

function normalizeOriginUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return `${parsed.origin}`;
  } catch {
    return null;
  }
}

/**
 * Resolves the canonical production base URL from environment configuration.
 * Avoids hardcoding localhost as the canonical origin for production builds.
 */
export function getSiteUrl(): string {
  const configured = normalizeOriginUrl(process.env.NEXT_PUBLIC_SITE_URL);
  if (configured) return configured;

  const platformOrigin =
    normalizeOriginUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ??
    normalizeOriginUrl(process.env.VERCEL_URL);
  if (platformOrigin) return platformOrigin;

  return process.env.NODE_ENV === "development"
    ? DEV_FALLBACK_SITE_URL
    : PRODUCTION_FALLBACK_SITE_URL;
}

export function toAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalizedPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${getSiteUrl()}${normalizedPath}`;
}

export const siteSeoConfig = {
  siteName: appConfig.appName,
  defaultTitle: "StayNest — PG, Hostel & Co-Living Discovery & Management",
  titleTemplate: "%s | StayNest",
  defaultDescription:
    "Discover structured PGs, student hostels, and co-living spaces with clear room categories, transparent monthly rent modes, and inquiry workflows on StayNest.",
  defaultOgImage: "/images/properties/hero-suite.png",
  defaultOgImageAlt: "Furnished PG and co-living interior showcased on StayNest",
  locale: "en_IN",
} as const;

export interface BuildPublicMetadataInput {
  title: string;
  description: string;
  canonicalPath: string;
  absoluteTitle?: boolean;
  noIndex?: boolean;
  ogTitle?: string;
  ogDescription?: string;
  imagePath?: string;
  imageAlt?: string;
}

export function buildPublicMetadata({
  title,
  description,
  canonicalPath,
  absoluteTitle = false,
  noIndex = false,
  ogTitle,
  ogDescription,
  imagePath = siteSeoConfig.defaultOgImage,
  imageAlt = siteSeoConfig.defaultOgImageAlt,
}: BuildPublicMetadataInput): Metadata {
  const resolvedOgTitle =
    ogTitle ?? (absoluteTitle ? title : `${title} | ${siteSeoConfig.siteName}`);
  const resolvedOgDescription = ogDescription ?? description;
  const imageUrl = toAbsoluteUrl(imagePath);

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    robots: {
      index: !noIndex,
      follow: true,
    },
    openGraph: {
      type: "website",
      locale: siteSeoConfig.locale,
      siteName: siteSeoConfig.siteName,
      title: resolvedOgTitle,
      description: resolvedOgDescription,
      url: toAbsoluteUrl(canonicalPath),
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 900,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: resolvedOgTitle,
      description: resolvedOgDescription,
      images: [imageUrl],
    },
  };
}

export function buildNoIndexMetadata(title: string, description: string): Metadata {
  return {
    title,
    description,
    robots: {
      index: false,
      follow: false,
      nocache: true,
    },
  };
}

/**
 * Escapes HTML/script boundary characters inside serialized JSON-LD payloads.
 */
export function serializeJsonLd(payload: unknown): string {
  return JSON.stringify(payload)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

export function buildStayNestHomeGraphJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: siteSeoConfig.siteName,
        url: siteUrl,
        description: siteSeoConfig.defaultDescription,
        logo: toAbsoluteUrl("/images/properties/hero-suite.png"),
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: siteSeoConfig.siteName,
        url: siteUrl,
        description: siteSeoConfig.defaultDescription,
        publisher: { "@id": `${siteUrl}/#organization` },
      },
    ],
  };
}

export interface BreadcrumbJsonLdItem {
  name: string;
  path: string;
}

export function buildBreadcrumbJsonLd(items: BreadcrumbJsonLdItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path),
    })),
  };
}

export function buildFaqJsonLd(faq: PublicFaqPageDto) {
  const entities = faq.categories.flatMap((category) =>
    category.items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  );

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entities,
  };
}

/**
 * Builds factual Accommodation structured data using only existing verified fields.
 * Intentionally omits fabricated street addresses, phone numbers, AggregateRating,
 * Review arrays, and real-time ItemAvailability claims.
 */
export function buildPropertyAccommodationJsonLd(property: PublicPropertyDetailDto) {
  const canonicalUrl = toAbsoluteUrl(`/properties/${property.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Accommodation",
    name: `${property.name} (${property.accommodationTypeLabel} · ${property.propertyTypeLabel})`,
    description: property.shortSummary,
    url: canonicalUrl,
    image: property.gallery.map((img) => toAbsoluteUrl(img.src)),
    address: {
      "@type": "PostalAddress",
      addressLocality: `${property.locality}, ${property.city}`,
      addressCountry: "IN",
    },
  };
}
