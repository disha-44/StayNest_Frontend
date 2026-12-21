import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { appConfig } from "@/lib/config/env";
import { isUpcomingIsoDate, sanitizeUpcomingIsoDate } from "@/lib/validations/public-search";
import { MOCK_MASTERS } from "@/mock/data/seed";
import { MOCK_FEATURED_PROPERTIES } from "@/mock/data/public/featured-properties";
import {
  hydrateRuntimeStore,
  persistRuntimeInquiries,
  runtimeCmsProperties,
  runtimeOperationalSettings,
  runtimeOrganizations,
  runtimeProperties,
  runtimePublicInquiries,
} from "@/mock/repositories/booking-inventory-store";
import {
  buildDetailExtensionFallback,
  buildRoomCategoryAvailability,
  MOCK_PROPERTY_DETAIL_EXTENSIONS,
  resolveRoomCategoryDescription,
  resolveRoomCategoryGallery,
  type PropertyDetailExtension,
} from "@/mock/data/public/property-details";
import { MOCK_PUBLIC_AMENITIES } from "@/mock/data/public/public-amenities";
import { MOCK_PROPERTY_REVIEWS } from "@/mock/data/public/property-reviews";
import {
  executeWithStoreRollback,
  snapshotArrayStore,
} from "@/mock/repositories/repository-utils";
import type { ApiResponse } from "@/types/api";
import type {
  CmsPropertySnapshotDto,
  PublicFeaturedPropertyDto,
  PublicInquiryReceiptDto,
  PublicInquirySubmissionDto,
  PublicPropertyDetailDto,
  PublicPropertyImageDto,
  PublicPropertyRatingSummaryDto,
  PublicPropertyReviewDto,
  PublicPropertyRoomCategoryDto,
  PublicPropertySearchParams,
  PublicRatingBreakdownItemDto,
  PublicReviewEligibilityDto,
  PublicReviewQueryParams,
  PublicRoomCategoryDetailDto,
  PublicRoomCategoryImageDto,
  PublicRoomCategoryRequestContext,
  PublicSearchFilterOptionsDto,
} from "@/types/entities";

export interface IPublicPropertyRepository {
  listFeaturedProperties(): Promise<ApiResponse<PublicFeaturedPropertyDto[]>>;
  searchProperties(
    params?: PublicPropertySearchParams,
  ): Promise<ApiResponse<PublicFeaturedPropertyDto[]>>;
  getPropertyBySlug(slug: string): Promise<ApiResponse<PublicPropertyDetailDto>>;
  getRoomCategoryBySlug(
    propertySlug: string,
    roomCategorySlug: string,
    context?: PublicRoomCategoryRequestContext,
  ): Promise<ApiResponse<PublicRoomCategoryDetailDto>>;
  getSearchFilterOptions(): Promise<ApiResponse<PublicSearchFilterOptionsDto>>;
  submitInquiry(
    payload: PublicInquirySubmissionDto,
  ): Promise<ApiResponse<PublicInquiryReceiptDto>>;
  getPropertyRatingSummary(
    propertyId: string,
  ): Promise<ApiResponse<PublicPropertyRatingSummaryDto>>;
  listPropertyReviews(
    params: PublicReviewQueryParams,
  ): Promise<ApiResponse<PublicPropertyReviewDto[]>>;
  getReviewEligibility(
    propertySlug: string,
  ): Promise<ApiResponse<PublicReviewEligibilityDto>>;
}

function buildMockSuccess<T>(data: T, extraMeta?: Record<string, unknown>): ApiResponse<T> {
  return {
    success: true,
    data: structuredClone(data),
    meta: {
      source: "mock",
      timestamp: new Date().toISOString(),
      ...extraMeta,
    },
    requestId: generateRequestId("PUB"),
  };
}

const INQUIRY_RECEIPT_COPY: Record<
  PublicInquirySubmissionDto["mode"],
  { typeLabel: string; heading: string; statusLabel: string; nextStep: string }
> = {
  GENERAL_INQUIRY: {
    typeLabel: "General Property Inquiry",
    heading: "Inquiry Received",
    statusLabel: "Inquiry recorded (Demo — not a booking)",
    nextStep:
      "The property team will follow up on your contact number to answer questions and share current room details. This inquiry does not reserve a room or confirm bed availability.",
  },
  AVAILABILITY_INQUIRY: {
    typeLabel: "Room Availability Inquiry",
    heading: "Availability Inquiry Received",
    statusLabel: "Availability inquiry recorded (Demo — confirmation pending)",
    nextStep:
      "The property team will verify upcoming bed or room openings for your preferred timeframe and contact you directly. Submitting this request does not hold a bed or guarantee availability.",
  },
  VISIT_REQUEST: {
    typeLabel: "Property Visit Request",
    heading: "Visit Request Received",
    statusLabel: "Visit request recorded (Demo — appointment pending)",
    nextStep:
      "The property team will call you to coordinate a convenient walkthrough slot. Your visit appointment is not confirmed until scheduled with the property desk.",
  },
};

const INQUIRY_IDEMPOTENCY_STORE = new Map<string, PublicInquiryReceiptDto>();
const INQUIRY_IN_FLIGHT_STORE = new Map<
  string,
  Promise<ApiResponse<PublicInquiryReceiptDto>>
>();

function stripPublicFeaturedOrg(
  base: PublicFeaturedPropertyDto,
): PublicFeaturedPropertyDto {
  const copy = {
    ...(base as PublicFeaturedPropertyDto & { orgId?: unknown }),
  };
  delete copy.orgId;
  return copy;
}

function resolveCmsPublishedProperty(base: PublicFeaturedPropertyDto): {
  isVisible: boolean;
  featured: PublicFeaturedPropertyDto;
  detailExtension?: PropertyDetailExtension;
  publishedSnapshot?: CmsPropertySnapshotDto;
} {
  const cleanBase = stripPublicFeaturedOrg(base);
  const runtimeProp = runtimeProperties.find((p) => p.id === cleanBase.id);
  const owningOrg = runtimeProp
    ? runtimeOrganizations.find((o) => o.id === runtimeProp.orgId)
    : undefined;
  if (
    !runtimeProp ||
    runtimeProp.status !== "ACTIVE" ||
    !runtimeProp.published ||
    !owningOrg ||
    owningOrg.status !== "ACTIVE"
  ) {
    return { isVisible: false, featured: cleanBase };
  }

  const cmsRecord = runtimeCmsProperties.find(
    (c) => c.orgId === runtimeProp.orgId && c.propertyId === cleanBase.id,
  );
  if (!cmsRecord) {
    return { isVisible: true, featured: cleanBase };
  }
  if (cmsRecord.publicationStatus !== "PUBLISHED" || !cmsRecord.published) {
    return { isVisible: false, featured: cleanBase };
  }

  const pub = cmsRecord.published;
  const publishedRoomCats = pub.roomCategories
    .filter((rc) => rc.publicationStatus === "PUBLISHED")
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const propertyImages: PublicPropertyImageDto[] = pub.gallery
    .filter(
      (img) =>
        img.association === "PROPERTY" &&
        img.isPublished &&
        img.isPublicApproved,
    )
    .sort((a, b) => {
      if (a.isCover !== b.isCover) return a.isCover ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    })
    .map((img) => ({
      src: img.src,
      alt: img.alt,
      width: img.width,
      height: img.height,
    }));

  const coverImage = propertyImages[0] ?? base.coverImage;
  const gallery = propertyImages.length > 0 ? propertyImages : [coverImage];

  const mappedCategories: PublicPropertyRoomCategoryDto[] = publishedRoomCats.map(
    (rc) => ({
      id: rc.id,
      slug: rc.slug,
      name: rc.name,
      sharingLabel: rc.sharingLabel,
      coolingLabel: rc.coolingLabel,
      occupancyMode: rc.occupancyMode,
      shortDescription: rc.shortDescription,
      furnishingDetails: rc.furnishingDetails,
      bathroomType: rc.bathroomType,
      includedAmenityCodes: [...rc.includedAmenityCodes],
      monthlyRent: rc.monthlyRent,
      billingIntervalLabel: rc.billingIntervalLabel,
      securityDeposit: rc.securityDeposit,
    }),
  );

  const sharingOptionsMap = new Map<string, { code: string; label: string }>();
  const coolingOptionsMap = new Map<string, { code: string; label: string }>();
  for (const rc of mappedCategories) {
    const shCode = rc.sharingLabel.trim().toUpperCase().replace(/[^A-Z]+/g, "_");
    sharingOptionsMap.set(shCode, { code: shCode, label: rc.sharingLabel });
    const coolCode = rc.coolingLabel === "AC" ? "AC" : "NON_AC";
    coolingOptionsMap.set(coolCode, { code: coolCode, label: rc.coolingLabel });
  }

  const minRent =
    mappedCategories.length > 0
      ? Math.min(...mappedCategories.map((rc) => rc.monthlyRent))
      : base.startingMonthlyRent;

  const featured: PublicFeaturedPropertyDto = stripPublicFeaturedOrg({
    ...cleanBase,
    name: pub.profile.displayName,
    propertyTypeLabel: pub.profile.propertyTypeLabel,
    accommodationType: pub.profile.accommodationType,
    accommodationTypeLabel: pub.profile.accommodationTypeLabel,
    locality: pub.profile.locality,
    city: pub.profile.city,
    shortSummary: pub.profile.shortDescription,
    coverImage,
    sharingOptions:
      sharingOptionsMap.size > 0
        ? Array.from(sharingOptionsMap.values())
        : base.sharingOptions,
    coolingOptions:
      coolingOptionsMap.size > 0
        ? Array.from(coolingOptionsMap.values())
        : base.coolingOptions,
    startingMonthlyRent: minRent,
    amenityCodes: [...pub.profile.amenityCodes],
    isFeatured: pub.profile.isFeatured,
  });

  const detailExtension: PropertyDetailExtension = {
    fullDescription: pub.profile.fullDescription,
    publicAddressNote: pub.profile.publicAddressNote,
    furnishingSummary: pub.profile.furnishingSummary,
    gallery,
    roomCategories: mappedCategories,
    pricingBreakdown: {
      startingRent: minRent,
      billingIntervalLabel: pub.profile.billingIntervalLabel,
      occupancyModeLabel: pub.profile.occupancyModeLabel,
      securityDeposit: pub.profile.securityDepositAmount,
      includedServices: [...pub.profile.includedServices],
      additionalCharges: [...pub.profile.additionalCharges],
    },
    houseRules: { ...pub.profile.houseRules },
  };

  return {
    isVisible: true,
    featured,
    detailExtension,
    publishedSnapshot: pub,
  };
}

function resolveCmsRoomCategoryGallery(
  category: PublicPropertyRoomCategoryDto,
  property: PublicPropertyDetailDto,
  publishedSnapshot?: CmsPropertySnapshotDto,
): PublicRoomCategoryImageDto[] {
  if (!publishedSnapshot) {
    return resolveRoomCategoryGallery(category, property);
  }

  const resolved: PublicRoomCategoryImageDto[] = [];
  const seenSrc = new Set<string>();
  const pushUnique = (
    src: string,
    alt: string,
    width: number,
    height: number,
    sourceTier: PublicRoomCategoryImageDto["sourceTier"],
    caption: string,
  ) => {
    if (seenSrc.has(src)) return;
    seenSrc.add(src);
    resolved.push({
      src,
      alt,
      width,
      height,
      sourceTier,
      isPublicApproved: true,
      caption,
    });
  };

  const orderedPublished = publishedSnapshot.gallery
    .filter((img) => img.isPublished && img.isPublicApproved)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  // Strict Tier 1: Explicitly public-approved physical room photos mapped to this room category
  for (const img of orderedPublished) {
    if (img.association === "ROOM" && img.roomCategoryId === category.id) {
      pushUnique(
        img.src,
        img.alt,
        img.width,
        img.height,
        "APPROVED_PHYSICAL_ROOM",
        img.caption || "Public-approved room layout photo",
      );
    }
  }

  // Strict Tier 2: Room-category representative imagery
  for (const img of orderedPublished) {
    if (img.association === "ROOM_CATEGORY" && img.roomCategoryId === category.id) {
      pushUnique(
        img.src,
        img.alt,
        img.width,
        img.height,
        "ROOM_CATEGORY",
        img.caption || `${category.name} · Category illustration`,
      );
    }
  }

  // Strict Tier 3: Published property gallery & cover fallback
  const fallbackPool =
    property.gallery.length > 0 ? property.gallery : [property.coverImage];
  for (const propImg of fallbackPool) {
    pushUnique(
      propImg.src,
      propImg.alt,
      propImg.width,
      propImg.height,
      "PROPERTY_FALLBACK",
      `${property.name} · Property showcase`,
    );
  }

  return resolved;
}

export class MockPublicPropertyRepository implements IPublicPropertyRepository {
  async listFeaturedProperties(): Promise<ApiResponse<PublicFeaturedPropertyDto[]>> {
    hydrateRuntimeStore();
    const featured = MOCK_FEATURED_PROPERTIES.map((item) =>
      resolveCmsPublishedProperty(item),
    )
      .filter((entry) => entry.isVisible && entry.featured.isFeatured)
      .map((entry) => entry.featured);
    return buildMockSuccess(featured, {
      pagination: {
        page: 1,
        pageSize: featured.length,
        totalItems: featured.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    });
  }

  async searchProperties(
    params: PublicPropertySearchParams = {},
  ): Promise<ApiResponse<PublicFeaturedPropertyDto[]>> {
    hydrateRuntimeStore();
    const location = params.location?.trim().toLowerCase() ?? "";
    const requestedPage = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(24, Math.max(1, params.pageSize ?? 6));
    const sort = params.sort ?? "recommended";

    const visibleCatalog = MOCK_FEATURED_PROPERTIES.map((item) =>
      resolveCmsPublishedProperty(item),
    )
      .filter((entry) => entry.isVisible)
      .map((entry) => entry.featured);

    const filtered = visibleCatalog.filter((item) => {
      if (location && location !== "all") {
        const haystack = `${item.name} ${item.locality} ${item.city}`.toLowerCase();
        if (!haystack.includes(location)) return false;
      }
      if (params.maxBudget !== undefined && item.startingMonthlyRent > params.maxBudget) {
        return false;
      }
      if (
        params.accommodationType &&
        params.accommodationType !== "ALL" &&
        item.accommodationType !== params.accommodationType
      ) {
        return false;
      }
      if (
        params.sharing &&
        params.sharing !== "ALL" &&
        !item.sharingOptions.some((s) => s.code === params.sharing)
      ) {
        return false;
      }
      if (
        params.cooling &&
        params.cooling !== "ALL" &&
        !item.coolingOptions.some((c) => c.code === params.cooling)
      ) {
        return false;
      }
      if (params.amenities && params.amenities.length > 0) {
        const hasAll = params.amenities.every((code) => item.amenityCodes.includes(code));
        if (!hasAll) return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sort === "rent_asc") {
        return a.startingMonthlyRent - b.startingMonthlyRent;
      }
      if (sort === "rent_desc") {
        return b.startingMonthlyRent - a.startingMonthlyRent;
      }
      // recommended: featured properties first, preserving catalog order
      if (a.isFeatured !== b.isFeatured) {
        return a.isFeatured ? -1 : 1;
      }
      return 0;
    });

    const totalItems = sorted.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = totalItems > 0 ? Math.min(requestedPage, totalPages) : 1;
    const paged = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

    return buildMockSuccess(paged, {
      sort,
      pagination: {
        page: safePage,
        pageSize,
        totalItems,
        totalPages,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1,
      },
    });
  }

  async getPropertyBySlug(slug: string): Promise<ApiResponse<PublicPropertyDetailDto>> {
    hydrateRuntimeStore();
    const normalizedSlug = slug.trim().toLowerCase();
    const found = MOCK_FEATURED_PROPERTIES.find(
      (item) => item.slug.toLowerCase() === normalizedSlug,
    );

    if (!found) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "The requested property could not be found.",
        }),
        requestId: generateRequestId("PUB"),
      };
    }

    const resolved = resolveCmsPublishedProperty(found);
    if (!resolved.isVisible) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "This accommodation listing is currently unpublished or unavailable.",
        }),
        requestId: generateRequestId("PUB"),
      };
    }

    const extension =
      resolved.detailExtension ??
      MOCK_PROPERTY_DETAIL_EXTENSIONS[resolved.featured.slug] ??
      buildDetailExtensionFallback(resolved.featured);

    const detail: PublicPropertyDetailDto = {
      ...resolved.featured,
      ...extension,
      seo: resolved.publishedSnapshot
        ? {
            metaTitle: resolved.publishedSnapshot.seo.metaTitle,
            metaDescription: resolved.publishedSnapshot.seo.metaDescription,
            ogTitle: resolved.publishedSnapshot.seo.ogTitle,
            ogDescription: resolved.publishedSnapshot.seo.ogDescription,
            ogImageSrc: resolved.publishedSnapshot.seo.ogImageSrc,
            noIndex: resolved.publishedSnapshot.seo.noIndex,
          }
        : undefined,
    };

    return buildMockSuccess(detail);
  }

  async getRoomCategoryBySlug(
    propertySlug: string,
    roomCategorySlug: string,
    context?: PublicRoomCategoryRequestContext,
  ): Promise<ApiResponse<PublicRoomCategoryDetailDto>> {
    const propertyResponse = await this.getPropertyBySlug(propertySlug);
    if (!propertyResponse.success) {
      return propertyResponse;
    }

    const property = propertyResponse.data;
    const runtimeProp = runtimeProperties.find((p) => p.id === property.id);
    const cmsRecord = runtimeCmsProperties.find(
      (c) =>
        c.propertyId === property.id &&
        (!runtimeProp || c.orgId === runtimeProp.orgId),
    );
    const publishedSnapshot =
      cmsRecord?.publicationStatus === "PUBLISHED" ? cmsRecord.published ?? undefined : undefined;
    const normalizedCategoryKey = roomCategorySlug.trim().toLowerCase();

    const matchedCategory = property.roomCategories.find(
      (cat) =>
        cat.slug.toLowerCase() === normalizedCategoryKey ||
        cat.id.toLowerCase() === normalizedCategoryKey,
    );

    if (!matchedCategory) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "The requested room category could not be found for this property.",
        }),
        requestId: generateRequestId("PUB"),
      };
    }

    const cmsMatchedCat = publishedSnapshot?.roomCategories.find(
      (rc) => rc.id === matchedCategory.id,
    );

    const otherRoomCategories = property.roomCategories.filter(
      (cat) => cat.id !== matchedCategory.id,
    );

    const detail: PublicRoomCategoryDetailDto = {
      property: {
        id: property.id,
        slug: property.slug,
        name: property.name,
        propertyTypeCode: property.propertyTypeCode,
        propertyTypeLabel: property.propertyTypeLabel,
        accommodationType: property.accommodationType,
        accommodationTypeLabel: property.accommodationTypeLabel,
        locality: property.locality,
        city: property.city,
        publicAddressNote: property.publicAddressNote,
        coverImage: property.coverImage,
        isDemoMock: property.isDemoMock,
      },
      roomCategory: {
        ...matchedCategory,
        description:
          cmsMatchedCat?.fullDescription ||
          resolveRoomCategoryDescription(matchedCategory, property.name),
        includedServices: property.pricingBreakdown.includedServices ?? [],
        additionalCharges: property.pricingBreakdown.additionalCharges ?? [],
        gallery: resolveCmsRoomCategoryGallery(
          matchedCategory,
          property,
          publishedSnapshot,
        ),
        availability: buildRoomCategoryAvailability({
          moveInDate: sanitizeUpcomingIsoDate(context?.moveInDate),
        }),
      },
      otherRoomCategories,
      allPropertyRoomCategories: property.roomCategories,
    };

    return buildMockSuccess(detail);
  }

  async getSearchFilterOptions(): Promise<ApiResponse<PublicSearchFilterOptionsDto>> {
    hydrateRuntimeStore();
    const visibleCatalog = MOCK_FEATURED_PROPERTIES.map((item) =>
      resolveCmsPublishedProperty(item),
    )
      .filter((entry) => entry.isVisible)
      .map((entry) => entry.featured);

    const localities = Array.from(
      new Set(visibleCatalog.map((p) => p.locality)),
    )
      .sort((a, b) => a.localeCompare(b))
      .map((loc) => ({
        label: `${loc}, Kolkata`,
        value: loc,
      }));

    const activeOrgIds = new Set(
      runtimeOrganizations
        .filter((o) => o.status === "ACTIVE")
        .map((o) => o.id),
    );
    const collectPublicTaxonomy = (
      group: "ACCOMMODATION_TYPE" | "ROOM_CATEGORY" | "COOLING_TYPE",
    ) => {
      const seen = new Map<string, (typeof MOCK_MASTERS)[number]>();
      for (const m of MOCK_MASTERS) {
        if (
          activeOrgIds.has(m.orgId) &&
          m.group === group &&
          m.isActive &&
          !seen.has(m.code)
        ) {
          seen.set(m.code, m);
        }
      }
      return Array.from(seen.values()).sort((a, b) => a.sortOrder - b.sortOrder);
    };

    const accommodationTypes = collectPublicTaxonomy("ACCOMMODATION_TYPE");

    const sharingTypes = collectPublicTaxonomy("ROOM_CATEGORY");

    const coolingTypes = collectPublicTaxonomy("COOLING_TYPE");

    const amenities = MOCK_PUBLIC_AMENITIES.filter((a) => a.isActive).sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );

    const options: PublicSearchFilterOptionsDto = {
      locations: [{ label: "All Kolkata localities", value: "ALL" }, ...localities],
      budgets: [
        { label: "Any monthly budget", value: "ANY" },
        { label: "Up to ₹5,000 / month", value: "5000" },
        { label: "Up to ₹6,000 / month", value: "6000" },
        { label: "Up to ₹8,000 / month", value: "8000" },
        { label: "Up to ₹10,000 / month", value: "10000" },
        { label: "Up to ₹12,000 / month", value: "12000" },
      ],
      accommodationTypes,
      sharingTypes,
      coolingTypes,
      amenities,
    };

    return buildMockSuccess(options);
  }

  async submitInquiry(
    payload: PublicInquirySubmissionDto,
  ): Promise<ApiResponse<PublicInquiryReceiptDto>> {
    const fieldErrors: Record<string, string[]> = {};
    if (!Object.prototype.hasOwnProperty.call(INQUIRY_RECEIPT_COPY, payload.mode)) {
      fieldErrors.mode = ["Select a valid inquiry mode"];
    }
    if (!payload.fullName.trim()) {
      fieldErrors.fullName = ["Full name is required"];
    }
    if (!/^[6-9]\d{9}$/.test(payload.phone.trim())) {
      fieldErrors.phone = ["Enter a valid 10-digit Indian mobile number"];
    }
    if (!payload.propertyName.trim()) {
      fieldErrors.propertyName = ["Property context is required"];
    }
    const cleanDate = payload.preferredDate?.trim() ?? "";
    if (cleanDate && !isUpcomingIsoDate(cleanDate)) {
      fieldErrors.preferredDate = ["Select today or a valid future date"];
    }

    if (Object.keys(fieldErrors).length > 0) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Please review the highlighted fields before submitting.",
          fieldErrors,
        }),
        requestId: generateRequestId("INQ"),
      };
    }

    hydrateRuntimeStore();
    const trimmedSlug = payload.propertySlug?.trim().toLowerCase();
    const trimmedName = payload.propertyName.trim().toLowerCase();
    const matchedProperty = payload.propertyId?.trim()
      ? MOCK_FEATURED_PROPERTIES.find((prop) => prop.id === payload.propertyId?.trim())
      : trimmedSlug
        ? MOCK_FEATURED_PROPERTIES.find((prop) => prop.slug.toLowerCase() === trimmedSlug)
        : MOCK_FEATURED_PROPERTIES.find(
            (prop) => prop.name.toLowerCase() === trimmedName,
          );

    const resolved = matchedProperty
      ? resolveCmsPublishedProperty(matchedProperty)
      : null;
    const erpProperty = matchedProperty
      ? runtimeProperties.find((p) => p.id === matchedProperty.id)
      : undefined;

    if (!matchedProperty || !resolved?.isVisible || !erpProperty) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message:
            "The requested accommodation could not be found or is no longer accepting inquiries.",
        }),
        requestId: generateRequestId("INQ"),
      };
    }

    const opSettings = runtimeOperationalSettings.find(
      (s) => s.orgId === erpProperty.orgId && s.propertyId === erpProperty.id,
    );
    if (
      payload.mode === "VISIT_REQUEST" &&
      opSettings &&
      opSettings.allowPublicVisitRequests === false
    ) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message:
            "Property visit requests are currently disabled for this accommodation.",
        }),
        requestId: generateRequestId("INQ"),
      };
    }

    const extension =
      resolved.detailExtension ??
      MOCK_PROPERTY_DETAIL_EXTENSIONS[resolved.featured.slug] ??
      buildDetailExtensionFallback(resolved.featured);
    const requestedCatId = payload.roomCategoryId?.trim();
    let resolvedRoomCategoryName =
      payload.roomCategoryName.trim() || "General room inquiry";
    if (requestedCatId && requestedCatId.toLowerCase() !== "general") {
      const matchedCategory = extension.roomCategories.find(
        (rc) => rc.id === requestedCatId,
      );
      if (!matchedCategory) {
        return {
          success: false,
          error: createApiErrorDetail(400, {
            message:
              "The selected room category is not available for this accommodation.",
          }),
          requestId: generateRequestId("INQ"),
        };
      }
      resolvedRoomCategoryName = matchedCategory.name;
    }

    const rawDedupeKey = payload.idempotencyKey?.trim();
    const scopedDedupeKey = rawDedupeKey
      ? `${erpProperty.orgId}:${erpProperty.id}:${payload.mode}:${rawDedupeKey}`
      : undefined;
    if (scopedDedupeKey) {
      const existing = INQUIRY_IDEMPOTENCY_STORE.get(scopedDedupeKey);
      if (existing) {
        return buildMockSuccess(existing);
      }
      const inFlight = INQUIRY_IN_FLIGHT_STORE.get(scopedDedupeKey);
      if (inFlight) {
        return inFlight;
      }
    }

    const work = (async (): Promise<ApiResponse<PublicInquiryReceiptDto>> => {
      await new Promise((resolve) => setTimeout(resolve, 260));

      // Optional QA fault-injection hook scoped strictly to mock mode
      if (appConfig.dataSourceMode === "mock" && typeof window !== "undefined") {
        try {
          if (window.sessionStorage.getItem("staynest:debug:failNextInquiry") === "1") {
            window.sessionStorage.removeItem("staynest:debug:failNextInquiry");
            return {
              success: false,
              error: createApiErrorDetail(500, {
                message:
                  "The inquiry service is temporarily unavailable (simulated error). Your details are preserved—please retry.",
              }),
              requestId: generateRequestId("INQ"),
            };
          }
        } catch {
          // Ignore storage restrictions
        }
      }

      const copy = INQUIRY_RECEIPT_COPY[payload.mode];
      const receipt: PublicInquiryReceiptDto = {
        inquiryReferenceId: generateRequestId("INQ"),
        mode: payload.mode,
        inquiryTypeLabel: copy.typeLabel,
        confirmationHeading: copy.heading,
        propertyName: resolved.featured.name,
        roomCategoryName: resolvedRoomCategoryName,
        preferredDate: cleanDate || undefined,
        statusLabel: copy.statusLabel,
        nextStepMessage: copy.nextStep,
        receivedAtIso: new Date().toISOString(),
        isDemoMock: true,
      };

      try {
        executeWithStoreRollback(
          [snapshotArrayStore(runtimePublicInquiries)],
          () => {
            runtimePublicInquiries.unshift({
              id: `inq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
              inquiryReferenceId: receipt.inquiryReferenceId,
              orgId: erpProperty.orgId,
              mode: payload.mode,
              modeLabel: copy.typeLabel,
              propertyId: matchedProperty.id,
              propertySlug: matchedProperty.slug,
              propertyName: resolved.featured.name,
              roomCategoryId: requestedCatId || "general",
              roomCategoryName: receipt.roomCategoryName,
              fullName: payload.fullName.trim(),
              phone: payload.phone.trim(),
              preferredMoveInDate: receipt.preferredDate,
              notes: payload.notes?.trim() || undefined,
              conversionStatus: "NEW",
              createdAtIso: receipt.receivedAtIso,
              isDemoMock: true,
            });
            persistRuntimeInquiries();
          },
        );
      } catch (error) {
        return {
          success: false,
          error: createApiErrorDetail(500, {
            message:
              error instanceof Error
                ? error.message
                : "Unable to record your inquiry right now. Please retry.",
          }),
          requestId: generateRequestId("INQ"),
        };
      }

      if (scopedDedupeKey) {
        INQUIRY_IDEMPOTENCY_STORE.set(scopedDedupeKey, receipt);
      }

      return buildMockSuccess(receipt);
    })();

    if (scopedDedupeKey) {
      INQUIRY_IN_FLIGHT_STORE.set(scopedDedupeKey, work);
    }

    try {
      return await work;
    } finally {
      if (scopedDedupeKey) {
        INQUIRY_IN_FLIGHT_STORE.delete(scopedDedupeKey);
      }
    }
  }

  async getPropertyRatingSummary(
    propertyId: string,
  ): Promise<ApiResponse<PublicPropertyRatingSummaryDto>> {
    hydrateRuntimeStore();
    const base = MOCK_FEATURED_PROPERTIES.find((p) => p.id === propertyId);
    const resolved = base ? resolveCmsPublishedProperty(base) : null;
    if (!resolved || !resolved.isVisible) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Reviews are not available for this accommodation.",
        }),
        requestId: generateRequestId("PUB"),
      };
    }

    const published = MOCK_PROPERTY_REVIEWS.filter(
      (r) => r.propertyId === propertyId && r.moderationStatus === "PUBLISHED",
    );
    const totalReviews = published.length;
    const sum = published.reduce((acc, r) => acc + r.rating, 0);
    const averageRating =
      totalReviews > 0 ? Math.round((sum / totalReviews) * 10) / 10 : null;

    const starLevels: (5 | 4 | 3 | 2 | 1)[] = [5, 4, 3, 2, 1];
    const breakdown: PublicRatingBreakdownItemDto[] = starLevels.map((stars) => {
      const count = published.filter((r) => r.rating === stars).length;
      const percentage =
        totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
      return { stars, count, percentage };
    });

    const highlights = published
      .filter((r) => r.rating >= 4 && r.title)
      .sort((a, b) => b.rating - a.rating || b.reviewDate.localeCompare(a.reviewDate))
      .slice(0, 3)
      .map((r) => r.title as string);

    return buildMockSuccess({
      propertyId,
      averageRating,
      totalReviews,
      breakdown,
      highlights,
      isDemoMock: true,
    });
  }

  async listPropertyReviews(
    params: PublicReviewQueryParams,
  ): Promise<ApiResponse<PublicPropertyReviewDto[]>> {
    hydrateRuntimeStore();
    const base = MOCK_FEATURED_PROPERTIES.find((p) => p.id === params.propertyId);
    const resolved = base ? resolveCmsPublishedProperty(base) : null;
    if (!resolved || !resolved.isVisible) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Reviews are not available for this accommodation.",
        }),
        requestId: generateRequestId("PUB"),
      };
    }

    const sort = params.sort ?? "recent";
    const requestedPage = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(20, Math.max(1, params.pageSize ?? 4));

    const filtered = MOCK_PROPERTY_REVIEWS.filter((review) => {
      if (review.propertyId !== params.propertyId) return false;
      if (review.moderationStatus !== "PUBLISHED") return false;
      if (params.rating !== undefined && review.rating !== params.rating) return false;
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sort === "highest") {
        return b.rating - a.rating || b.reviewDate.localeCompare(a.reviewDate);
      }
      if (sort === "lowest") {
        return a.rating - b.rating || b.reviewDate.localeCompare(a.reviewDate);
      }
      return b.reviewDate.localeCompare(a.reviewDate);
    });

    const totalItems = sorted.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = totalItems > 0 ? Math.min(requestedPage, totalPages) : 1;
    const paged = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

    return buildMockSuccess(paged, {
      sort,
      pagination: {
        page: safePage,
        pageSize,
        totalItems,
        totalPages,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1,
      },
    });
  }

  async getReviewEligibility(
    propertySlug: string,
  ): Promise<ApiResponse<PublicReviewEligibilityDto>> {
    const cleanSlug = propertySlug.trim();
    return buildMockSuccess({
      status: "UNAUTHENTICATED",
      canSubmit: false,
      isDemoPlaceholder: true,
      message:
        "Review submission is limited to authenticated residents with a completed stay at this property (one review per stay, published after moderation review). Because this preview uses mock portals without live stay-history authentication, sign in first or await backend integration.",
      loginHref: cleanSlug
        ? `/login?next=${encodeURIComponent(`/properties/${cleanSlug}#reviews`)}`
        : "/login",
      expectedModerationStatus: "PENDING_REVIEW",
    });
  }
}
