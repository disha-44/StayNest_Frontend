import type { EntityId } from "@/types/common";
import { siteSeoConfig } from "@/lib/config/seo";
import { MOCK_HOMEPAGE_CONTENT } from "@/mock/data/public/homepage-content";
import { MOCK_FEATURED_PROPERTIES } from "@/mock/data/public/featured-properties";
import {
  MOCK_PROPERTY_DETAIL_EXTENSIONS,
  resolveRoomCategoryDescription,
} from "@/mock/data/public/property-details";
import { MOCK_ROOMS } from "@/mock/data/seed";
import { MOCK_PROPERTY_SETTINGS } from "@/mock/data/settings-seed";
import type {
  CmsAuditEntryDto,
  CmsGalleryAssetDto,
  CmsHomepageContentRecordDto,
  CmsPropertyContentRecordDto,
  CmsPropertySnapshotDto,
  CmsRoomCategoryPresentationDto,
} from "@/types/entities";

const SEED_TIMESTAMP = "2026-12-10T10:00:00.000Z";
const SEED_ACTOR = "Vikram Chatterjee (Owner · Demo)";

function buildPropertySnapshotFromSeed(propertyId: string): CmsPropertySnapshotDto {
  const featured = MOCK_FEATURED_PROPERTIES.find((p) => p.id === propertyId);
  const settings = MOCK_PROPERTY_SETTINGS.find((s) => s.propertyId === propertyId);
  if (!featured || !settings) {
    throw new Error(`Missing public/settings seed for CMS property ${propertyId}`);
  }

  const ext = MOCK_PROPERTY_DETAIL_EXTENSIONS[featured.slug];
  const propertyRooms = MOCK_ROOMS.filter((r) => r.propertyId === propertyId);

  const roomCategories: CmsRoomCategoryPresentationDto[] = (ext?.roomCategories ?? []).map(
    (rc, index) => {
      const matchingRooms = propertyRooms.filter(
        (room) =>
          room.roomCategoryId === rc.id ||
          room.roomCategoryName?.toLowerCase() === rc.name.toLowerCase(),
      );
      const linkedTotalBeds = matchingRooms.reduce((sum, r) => sum + r.beds.length, 0);

      return {
        id: rc.id,
        slug: rc.slug,
        name: rc.name,
        sharingLabel: rc.sharingLabel,
        coolingLabel: rc.coolingLabel,
        occupancyMode: rc.occupancyMode,
        shortDescription: rc.shortDescription ?? resolveRoomCategoryDescription(rc, featured.name),
        fullDescription: resolveRoomCategoryDescription(rc, featured.name),
        furnishingDetails: rc.furnishingDetails ?? "Bed, wardrobe, study table, chair",
        bathroomType: rc.bathroomType ?? "Attached or shared washroom",
        includedAmenityCodes: [...rc.includedAmenityCodes],
        monthlyRent: rc.monthlyRent,
        securityDeposit: rc.securityDeposit ?? rc.monthlyRent,
        billingIntervalLabel: rc.billingIntervalLabel,
        currency: "INR",
        publicationStatus: "PUBLISHED",
        isFeatured: index < 2,
        sortOrder: index + 1,
        linkedPhysicalRoomCount: matchingRooms.length,
        linkedTotalBeds,
      };
    },
  );

  const gallery: CmsGalleryAssetDto[] = [];
  const rawGallery = ext?.gallery ?? [featured.coverImage];
  rawGallery.forEach((img, idx) => {
    gallery.push({
      id: `cms_img_${propertyId}_prop_${idx + 1}`,
      propertyId,
      src: img.src,
      alt: img.alt,
      caption: idx === 0 ? `${featured.name} — Primary public cover photo` : `${featured.name} showcase interior`,
      association: "PROPERTY",
      isPublicApproved: true,
      isCover: idx === 0,
      sortOrder: idx + 1,
      isPublished: true,
      width: img.width,
      height: img.height,
      updatedAtIso: SEED_TIMESTAMP,
    });
  });

  // Add seeded room-category & approved room-showcase assets honoring strict 3-tier hierarchy
  if (propertyId === "prop_saltlake_01") {
    gallery.push(
      {
        id: "cms_img_slk_rc_double_approved",
        propertyId,
        src: "/images/properties/sunrise-residency.png",
        alt: "Approved public showcase of Executive Twin Sharing AC layout with desks and wardrobes",
        caption: "Executive Twin Sharing AC — Public-approved showcase layout",
        association: "ROOM",
        roomCategoryId: "rc_slk_double_ac",
        roomNoLabel: "Sample Twin AC Showcase",
        isPublicApproved: true,
        isCover: false,
        sortOrder: gallery.length + 1,
        isPublished: true,
        width: 1200,
        height: 900,
        updatedAtIso: SEED_TIMESTAMP,
      },
      {
        id: "cms_img_slk_rc_single_cat",
        propertyId,
        src: "/images/properties/hero-suite.png",
        alt: "Private Single AC Room category representation with workstation",
        caption: "Private Single AC Room — Category interior representation",
        association: "ROOM_CATEGORY",
        roomCategoryId: "rc_slk_single_ac",
        isPublicApproved: true,
        isCover: false,
        sortOrder: gallery.length + 2,
        isPublished: true,
        width: 1200,
        height: 900,
        updatedAtIso: SEED_TIMESTAMP,
      },
      {
        id: "cms_img_slk_rc_triple_cat",
        propertyId,
        src: "/images/properties/scholar-haven.png",
        alt: "Comfort Triple Sharing category representation with study desks",
        caption: "Comfort Triple Sharing — Category study layout",
        association: "ROOM_CATEGORY",
        roomCategoryId: "rc_slk_triple",
        isPublicApproved: true,
        isCover: false,
        sortOrder: gallery.length + 3,
        isPublished: true,
        width: 1200,
        height: 900,
        updatedAtIso: SEED_TIMESTAMP,
      },
    );
  } else if (propertyId === "prop_newtown_02") {
    gallery.push(
      {
        id: "cms_img_nwt_rc_single_approved",
        propertyId,
        src: "/images/properties/hero-suite.png",
        alt: "Approved public showcase of Private Studio Suite bedroom and workstation",
        caption: "Private Studio Suite — Public-approved showcase",
        association: "ROOM",
        roomCategoryId: "rc_nwt_single",
        roomNoLabel: "Sample Studio Showcase",
        isPublicApproved: true,
        isCover: false,
        sortOrder: gallery.length + 1,
        isPublished: true,
        width: 1200,
        height: 900,
        updatedAtIso: SEED_TIMESTAMP,
      },
      {
        id: "cms_img_nwt_rc_double_cat",
        propertyId,
        src: "/images/properties/sunrise-residency.png",
        alt: "Co-Living Twin AC category room representation",
        caption: "Co-Living Twin AC — Category representation",
        association: "ROOM_CATEGORY",
        roomCategoryId: "rc_nwt_double",
        isPublicApproved: true,
        isCover: false,
        sortOrder: gallery.length + 2,
        isPublished: true,
        width: 1200,
        height: 900,
        updatedAtIso: SEED_TIMESTAMP,
      },
    );
  }

  const title = `${featured.name} — ${featured.accommodationTypeLabel} in ${featured.locality}, ${featured.city}`;
  const description = `${featured.shortSummary} Configured ${featured.propertyTypeLabel} starting from ₹${featured.startingMonthlyRent}/month. Availability confirmed directly on inquiry.`;

  return {
    profile: {
      propertyId,
      propertyCode: settings.propertyCode,
      slug: featured.slug,
      displayName: featured.name,
      propertyTypeCode: featured.propertyTypeCode,
      propertyTypeLabel: featured.propertyTypeLabel,
      accommodationType: featured.accommodationType,
      accommodationTypeLabel: featured.accommodationTypeLabel,
      locality: featured.locality,
      city: featured.city,
      publicAddressNote: ext?.publicAddressNote ?? settings.addressLine,
      contactPhone: settings.contactPhone,
      contactEmail: settings.contactEmail,
      shortDescription: featured.shortSummary,
      fullDescription: ext?.fullDescription ?? featured.shortSummary,
      furnishingSummary:
        ext?.furnishingSummary ??
        "Furnished rooms equipped with beds, mattresses, storage cupboards, and work tables.",
      mealServiceDescription:
        propertyId === "prop_saltlake_01"
          ? "Balanced daily breakfast, lunch, evening tea/snacks, and dinner prepared in-house (optional subscription or included per plan)."
          : "Flexible co-living breakfast and dinner subscription alongside shared microwave and pantry facilities.",
      startingRentNote: `Starting from ₹${featured.startingMonthlyRent.toLocaleString("en-IN")}/month (actual availability confirmed on inquiry)`,
      billingIntervalLabel: ext?.pricingBreakdown.billingIntervalLabel ?? "Monthly (per bed)",
      occupancyModeLabel:
        ext?.pricingBreakdown.occupancyModeLabel ?? "Per bed & exclusive room options",
      securityDepositAmount: ext?.pricingBreakdown.securityDeposit ?? featured.startingMonthlyRent,
      includedServices: [...(ext?.pricingBreakdown.includedServices ?? [])],
      additionalCharges: [...(ext?.pricingBreakdown.additionalCharges ?? [])],
      houseRules: { ...(ext?.houseRules ?? {}) },
      customRuleHighlights: [
        {
          id: `rule_${propertyId}_quiet`,
          title: "Quiet study hours",
          summary: "Keep corridors and shared study zones peaceful after 10:00 PM.",
          isPublished: true,
        },
        {
          id: `rule_${propertyId}_visitors`,
          title: "Guest & visitor check-in",
          summary: ext?.houseRules.visitorPolicy ?? "Visitors must sign in at reception during daytime hours.",
          isPublished: true,
        },
      ],
      amenityCodes: [...featured.amenityCodes],
      amenityHighlights: {
        WIFI: "Fiber-backed Wi-Fi across study desks and bedrooms",
        MEALS: "Daily dining plan options published weekly",
        CLEANING: "Scheduled housekeeping for rooms and common areas",
      },
      isFeatured: featured.isFeatured,
      featuredRoomCategoryIds: roomCategories.slice(0, 2).map((rc) => rc.id),
    },
    roomCategories,
    gallery,
    seo: {
      metaTitle: title,
      metaDescription: description,
      ogTitle: `${title} | StayNest`,
      ogDescription: description,
      ogImageSrc: featured.coverImage.src,
      canonicalPath: `/properties/${featured.slug}`,
      noIndex: false,
      homepageMetaTitle: siteSeoConfig.defaultTitle,
      homepageMetaDescription: siteSeoConfig.defaultDescription,
    },
  };
}

const metroHomepageContent = (() => {
  const base = structuredClone(MOCK_HOMEPAGE_CONTENT);
  base.hero.headline = "Metro Nest Co-Living in Bengaluru";
  base.hero.subheadline =
    "Thoughtfully managed urban twin and studio residences designed for hybrid professionals.";
  return base;
})();

export const MOCK_CMS_HOMEPAGE_RECORDS_BY_ORG: Record<
  EntityId,
  CmsHomepageContentRecordDto
> = {
  org_sunrise_01: {
    orgId: "org_sunrise_01",
    publicationStatus: "PUBLISHED",
    hasUnpublishedDraftChanges: false,
    draft: structuredClone(MOCK_HOMEPAGE_CONTENT),
    published: structuredClone(MOCK_HOMEPAGE_CONTENT),
    seoDraft: {
      metaTitle: siteSeoConfig.defaultTitle,
      metaDescription: siteSeoConfig.defaultDescription,
      ogImageSrc: siteSeoConfig.defaultOgImage,
    },
    seoPublished: {
      metaTitle: siteSeoConfig.defaultTitle,
      metaDescription: siteSeoConfig.defaultDescription,
      ogImageSrc: siteSeoConfig.defaultOgImage,
    },
    lastSavedAtIso: SEED_TIMESTAMP,
    lastPublishedAtIso: SEED_TIMESTAMP,
    updatedBy: SEED_ACTOR,
  },
  org_metro_02: {
    orgId: "org_metro_02",
    publicationStatus: "DRAFT",
    hasUnpublishedDraftChanges: true,
    draft: structuredClone(metroHomepageContent),
    published: structuredClone(metroHomepageContent),
    seoDraft: {
      metaTitle: "Metro Nest Co-Living | Urban Managed Residences",
      metaDescription:
        "Independent co-living residence storefront managed by Metro Nest Hospitality.",
      ogImageSrc: siteSeoConfig.defaultOgImage,
    },
    seoPublished: {
      metaTitle: "Metro Nest Co-Living | Urban Managed Residences",
      metaDescription:
        "Independent co-living residence storefront managed by Metro Nest Hospitality.",
      ogImageSrc: siteSeoConfig.defaultOgImage,
    },
    lastSavedAtIso: SEED_TIMESTAMP,
    updatedBy: "Anirban Sen (Owner · Demo)",
  },
};

export const MOCK_CMS_HOMEPAGE_RECORD: CmsHomepageContentRecordDto =
  MOCK_CMS_HOMEPAGE_RECORDS_BY_ORG.org_sunrise_01;

export const MOCK_CMS_PROPERTY_RECORDS: CmsPropertyContentRecordDto[] = [
  {
    orgId: "org_sunrise_01",
    propertyId: "prop_saltlake_01",
    propertyCode: "SN-SLK-01",
    slug: "sunrise-residency-salt-lake",
    publicationStatus: "PUBLISHED",
    hasUnpublishedDraftChanges: false,
    draft: buildPropertySnapshotFromSeed("prop_saltlake_01"),
    published: buildPropertySnapshotFromSeed("prop_saltlake_01"),
    lastSavedAtIso: SEED_TIMESTAMP,
    lastPublishedAtIso: SEED_TIMESTAMP,
    updatedBy: SEED_ACTOR,
  },
  {
    orgId: "org_sunrise_01",
    propertyId: "prop_newtown_02",
    propertyCode: "SN-NWT-02",
    slug: "lakeside-coliving-new-town",
    publicationStatus: "PUBLISHED",
    hasUnpublishedDraftChanges: false,
    draft: buildPropertySnapshotFromSeed("prop_newtown_02"),
    published: buildPropertySnapshotFromSeed("prop_newtown_02"),
    lastSavedAtIso: SEED_TIMESTAMP,
    lastPublishedAtIso: SEED_TIMESTAMP,
    updatedBy: SEED_ACTOR,
  },
];

export const MOCK_CMS_AUDIT_LOG: CmsAuditEntryDto[] = [
  {
    id: "cms_aud_seed_01",
    orgId: "org_sunrise_01",
    propertyId: "prop_saltlake_01",
    scope: "PUBLICATION",
    action: "PUBLISH",
    summary: "Published Sunrise Residency public profile, 3 room categories, and gallery assets.",
    timestampIso: SEED_TIMESTAMP,
    actorLabel: SEED_ACTOR,
    isDemoMock: true,
  },
  {
    id: "cms_aud_seed_02",
    orgId: "org_sunrise_01",
    propertyId: "prop_newtown_02",
    scope: "PUBLICATION",
    action: "PUBLISH",
    summary: "Published Lakeside Co-Living public profile, 2 room categories, and gallery assets.",
    timestampIso: SEED_TIMESTAMP,
    actorLabel: SEED_ACTOR,
    isDemoMock: true,
  },
];
