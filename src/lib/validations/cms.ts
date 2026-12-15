import { z } from "zod";
import { emailSchema, indianPhoneSchema, nonEmptyStringSchema } from "@/lib/validations/common";

export const APPROVED_PUBLIC_IMAGE_ASSETS = [
  {
    src: "/images/properties/hero-suite.png",
    alt: "Sunlit furnished StayNest single bedroom with wooden study desk and natural light",
    width: 1200,
    height: 900,
  },
  {
    src: "/images/properties/sunrise-residency.png",
    alt: "Twin-sharing AC bedroom with wooden wardrobes and natural daylight",
    width: 1200,
    height: 900,
  },
  {
    src: "/images/properties/lakeside-coliving.png",
    alt: "Contemporary co-living common lounge and dining area",
    width: 1200,
    height: 900,
  },
  {
    src: "/images/properties/scholar-haven.png",
    alt: "Quiet study-focused room interior with bookshelf and desk",
    width: 1200,
    height: 900,
  },
] as const;

const DISALLOWED_PRIVATE_PREFIXES = ["/admin", "/portal", "/staff", "/api", "/docs", "/login"];

export function isApprovedPublicMediaUrl(rawValue: string): boolean {
  const value = rawValue.trim();
  if (!value || value.length > 500) return false;
  if (/[\s<>]/.test(value)) return false;
  const lower = value.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
    return false;
  }

  if (value.startsWith("/")) {
    if (value.startsWith("//") || value.includes("..")) return false;
    if (DISALLOWED_PRIVATE_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
      return false;
    }
    return /^\/images\/[a-z0-9/_-]+\.(png|jpg|jpeg|webp|avif)$/i.test(value);
  }

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return false;
    if (!parsed.hostname || !parsed.hostname.includes(".")) return false;
    if (parsed.hostname === "localhost" || parsed.hostname.startsWith("127.")) return false;
    return true;
  } catch {
    return false;
  }
}

export function isApprovedPublicHref(rawValue: string): boolean {
  const value = rawValue.trim();
  if (!value) return false;
  const lower = value.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("//")) {
    return false;
  }
  if (value.startsWith("#")) return value.length > 1;
  if (!value.startsWith("/")) return false;
  if (DISALLOWED_PRIVATE_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return false;
  }
  return true;
}

export const approvedMediaUrlSchema = z
  .string()
  .trim()
  .min(1, "Image URL is required")
  .refine(isApprovedPublicMediaUrl, {
    message:
      "Enter a valid approved /images/... path or https:// image URL (private or unsafe URLs are rejected).",
  });

export const cmsHomepageFormSchema = z.object({
  eyebrow: nonEmptyStringSchema("Hero eyebrow", 80),
  headline: nonEmptyStringSchema("Hero heading", 120),
  subheadline: nonEmptyStringSchema("Hero subtitle", 280),
  primaryCtaLabel: nonEmptyStringSchema("Primary CTA label", 48),
  primaryCtaHref: z
    .string()
    .trim()
    .refine(isApprovedPublicHref, { message: "Use a valid public internal route (e.g. /properties)" }),
  secondaryCtaLabel: nonEmptyStringSchema("Secondary CTA label", 48),
  secondaryCtaHref: z
    .string()
    .trim()
    .refine(isApprovedPublicHref, { message: "Use a valid public anchor or internal route" }),
  heroImageSrc: approvedMediaUrlSchema,
  heroImageAlt: nonEmptyStringSchema("Hero image alt text", 180),
  benefitsHeading: nonEmptyStringSchema("Benefits heading", 140),
  benefitsSubheading: nonEmptyStringSchema("Benefits subheading", 280),
  ctaHeadline: nonEmptyStringSchema("CTA headline", 140),
  ctaDescription: nonEmptyStringSchema("CTA description", 280),
  demoContactLabel: nonEmptyStringSchema("Contact label", 100),
  demoContactPhone: nonEmptyStringSchema("Contact phone", 40),
  demoContactEmail: nonEmptyStringSchema("Contact email", 120),
  demoContactAddress: nonEmptyStringSchema("Location summary", 180),
  seoMetaTitle: nonEmptyStringSchema("Homepage SEO title", 80),
  seoMetaDescription: z
    .string()
    .trim()
    .min(20, "Homepage SEO description should be at least 20 characters")
    .max(200, "Homepage SEO description must be at most 200 characters"),
});

export type CmsHomepageFormValues = z.infer<typeof cmsHomepageFormSchema>;

export const cmsPropertyProfileSchema = z.object({
  displayName: nonEmptyStringSchema("Display name", 100),
  propertyTypeLabel: nonEmptyStringSchema("Property type label", 60),
  accommodationType: z.enum(["LADIES", "GENTS", "CO_LIVING"]),
  locality: nonEmptyStringSchema("Locality", 100),
  city: nonEmptyStringSchema("City", 60),
  publicAddressNote: nonEmptyStringSchema("Public address summary", 220),
  contactPhone: indianPhoneSchema,
  contactEmail: z
    .string()
    .trim()
    .refine((v) => !v || emailSchema.safeParse(v).success, {
      message: "Enter a valid contact email address",
    }),
  shortDescription: z
    .string()
    .trim()
    .min(12, "Short description must be at least 12 characters")
    .max(240, "Short description must be at most 240 characters"),
  fullDescription: z
    .string()
    .trim()
    .min(24, "Full description must be at least 24 characters")
    .max(1200, "Full description must be at most 1200 characters"),
  furnishingSummary: nonEmptyStringSchema("Furnishing summary", 400),
  mealServiceDescription: nonEmptyStringSchema("Meal service description", 400),
  startingRentNote: nonEmptyStringSchema("Starting rent note", 180),
  includedServicesText: z.string().trim().min(3, "Include at least one service line"),
  additionalChargesText: z.string().trim().max(800, "Additional charges text is too long"),
  visitorPolicy: z.string().trim().max(300, "Visitor policy must be under 300 characters"),
  entryTiming: z.string().trim().max(300, "Entry timing must be under 300 characters"),
  foodPolicy: z.string().trim().max(300, "Food policy must be under 300 characters"),
  smokingPolicy: z.string().trim().max(300, "Smoking policy must be under 300 characters"),
  cancellationPolicy: z.string().trim().max(300, "Cancellation policy must be under 300 characters"),
  isFeatured: z.boolean(),
});

export type CmsPropertyProfileFormValues = z.infer<typeof cmsPropertyProfileSchema>;

export const cmsRoomCategoryFormSchema = z.object({
  name: nonEmptyStringSchema("Category display title", 90),
  shortDescription: z
    .string()
    .trim()
    .min(10, "Short description must be at least 10 characters")
    .max(240, "Short description must be under 240 characters"),
  fullDescription: z
    .string()
    .trim()
    .min(16, "Full description must be at least 16 characters")
    .max(800, "Full description must be under 800 characters"),
  furnishingDetails: nonEmptyStringSchema("Furnishing summary", 240),
  bathroomType: nonEmptyStringSchema("Bathroom label", 100),
  monthlyRent: z.coerce
    .number({ error: "Monthly rent must be a valid number" })
    .min(1000, "Monthly rent must be at least ₹1,000")
    .max(250000, "Monthly rent looks too high"),
  securityDeposit: z.coerce
    .number({ error: "Security deposit must be a valid number" })
    .min(0, "Security deposit cannot be negative")
    .max(500000, "Security deposit looks too high"),
  publicationStatus: z.enum(["DRAFT", "PUBLISHED", "UNPUBLISHED"]),
  isFeatured: z.boolean(),
  sortOrder: z.coerce.number().int().min(1).max(99),
});

export type CmsRoomCategoryFormValues = z.infer<typeof cmsRoomCategoryFormSchema>;

export const cmsGalleryAssetSchema = z.object({
  src: approvedMediaUrlSchema,
  alt: nonEmptyStringSchema("Image alt text", 180),
  caption: nonEmptyStringSchema("Image caption", 140),
  association: z.enum(["PROPERTY", "ROOM_CATEGORY", "ROOM"]),
  roomCategoryId: z.string().trim().optional(),
  roomNoLabel: z.string().trim().max(40, "Room label must be under 40 characters").optional(),
  isPublicApproved: z.boolean(),
  isCover: z.boolean(),
  isPublished: z.boolean(),
});

export type CmsGalleryAssetFormValues = z.infer<typeof cmsGalleryAssetSchema>;

export const cmsSeoFormSchema = z.object({
  metaTitle: z
    .string()
    .trim()
    .min(10, "Meta title must be at least 10 characters")
    .max(100, "Meta title should stay concise (max 100 characters)"),
  metaDescription: z
    .string()
    .trim()
    .min(25, "Meta description must be at least 25 characters")
    .max(220, "Meta description must be under 220 characters"),
  ogTitle: z
    .string()
    .trim()
    .min(10, "Open Graph title must be at least 10 characters")
    .max(100, "Open Graph title must be under 100 characters"),
  ogDescription: z
    .string()
    .trim()
    .min(25, "Open Graph description must be at least 25 characters")
    .max(220, "Open Graph description must be under 220 characters"),
  ogImageSrc: approvedMediaUrlSchema,
  noIndex: z.boolean(),
});

export type CmsSeoFormValues = z.infer<typeof cmsSeoFormSchema>;
