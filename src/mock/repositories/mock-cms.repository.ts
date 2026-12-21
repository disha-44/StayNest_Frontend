import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { siteSeoConfig } from "@/lib/config/seo";
import {
  APPROVED_PUBLIC_IMAGE_ASSETS,
  isApprovedPublicHref,
  isApprovedPublicMediaUrl,
} from "@/lib/validations/cms";
import { emailSchema, indianPhoneSchema } from "@/lib/validations/common";
import { MOCK_PUBLIC_AMENITIES } from "@/mock/data/public/public-amenities";
import {
  ensureCmsHomepageForOrg,
  getCmsHomepageForOrg,
  hydrateRuntimeStore,
  persistRuntimeCms,
  runtimeCmsAuditLog,
  runtimeCmsHomepageByOrg,
  runtimeCmsProperties,
  runtimeOperationalSettings,
  runtimePropertySettings,
  runtimeRooms,
} from "@/mock/repositories/booking-inventory-store";
import type { ICmsRepository } from "@/mock/repositories/interfaces";
import {
  executeWithStoreRollback,
  snapshotArrayStore,
  snapshotRecordStore,
  TenantIdempotencyCache,
} from "@/mock/repositories/repository-utils";
import {
  requireOwnerOrStaffAccess,
  type VerifiedCallerContext,
} from "@/mock/repositories/tenant-context";
import type { ApiResponse, SupportedHttpErrorStatus } from "@/types/api";
import type {
  AccommodationTypeCode,
  CmsAuditEntryDto,
  CmsGalleryAssetDto,
  CmsHomepageContentRecordDto,
  CmsPropertyContentRecordDto,
  CmsReadinessItemDto,
  CmsRoomCategoryPresentationDto,
  CmsSeoMetadataDto,
  DiscardCmsDraftInput,
  OwnerCmsWorkspaceDto,
  PropertySummaryDto,
  PublishCmsContentInput,
  RemoveCmsGalleryAssetInput,
  ReorderCmsGalleryInput,
  SaveCmsAmenitiesDraftInput,
  SaveCmsGalleryAssetInput,
  SaveCmsHomepageDraftInput,
  SaveCmsPropertyProfileDraftInput,
  SaveCmsRoomCategoryDraftInput,
  SaveCmsSeoDraftInput,
  SetCmsGalleryCoverInput,
  UnpublishCmsPropertyInput,
} from "@/types/entities";

const cmsHomepageIdempotency =
  new TenantIdempotencyCache<CmsHomepageContentRecordDto>();
const cmsProfileIdempotency =
  new TenantIdempotencyCache<CmsPropertyContentRecordDto>();
const cmsRoomCatIdempotency =
  new TenantIdempotencyCache<CmsRoomCategoryPresentationDto>();
const cmsGalleryIdempotency =
  new TenantIdempotencyCache<CmsGalleryAssetDto[]>();
const cmsSeoIdempotency = new TenantIdempotencyCache<CmsSeoMetadataDto>();
const cmsWorkspaceIdempotency =
  new TenantIdempotencyCache<OwnerCmsWorkspaceDto>();

function authorizeCmsAccess(propertyId?: string):
  | {
      ok: true;
      caller: VerifiedCallerContext;
      property?: PropertySummaryDto;
    }
  | { ok: false; status: SupportedHttpErrorStatus; message: string } {
  const access = requireOwnerOrStaffAccess({
    propertyId,
    requiredPermission: "cms.publish",
  });
  if (!access.ok) {
    return { ok: false, status: access.status, message: access.message };
  }
  if (propertyId && !access.data.property) {
    return {
      ok: false,
      status: 403,
      message: "Unable to verify authorized property context for CMS.",
    };
  }
  return {
    ok: true,
    caller: access.data.caller,
    property: access.data.property,
  };
}

const ACCOMMODATION_LABELS: Record<AccommodationTypeCode, string> = {
  LADIES: "Ladies PG",
  GENTS: "Gents PG",
  CO_LIVING: "Co-living",
};

function cloneData<T>(value: T): T {
  return structuredClone(value);
}

function buildSuccess<T>(data: T): ApiResponse<T> {
  return {
    success: true,
    data: cloneData(data),
    meta: {
      source: "mock",
      timestamp: new Date().toISOString(),
    },
    requestId: generateRequestId("CMS"),
  };
}

function buildError<T>(
  status: 400 | 401 | 403 | 404 | 409 | 422 | 429 | 500,
  message: string,
  fieldErrors?: Record<string, string[]>,
): ApiResponse<T> {
  return {
    success: false,
    error: createApiErrorDetail(status, {
      message,
      fieldErrors,
    }),
    requestId: generateRequestId("CMS"),
  };
}

function shouldSimulateFailure(flag?: boolean): boolean {
  if (flag) return true;
  if (typeof window !== "undefined") {
    try {
      if (window.sessionStorage.getItem("staynest:debug:failNextCms") === "1") {
        window.sessionStorage.removeItem("staynest:debug:failNextCms");
        return true;
      }
    } catch {
      // Ignore storage access errors
    }
  }
  return false;
}

function appendCmsAudit(
  caller: VerifiedCallerContext,
  entry: Omit<
    CmsAuditEntryDto,
    "id" | "orgId" | "timestampIso" | "actorLabel" | "isDemoMock"
  >,
): void {
  runtimeCmsAuditLog.unshift({
    id: generateRequestId("CMSAUD"),
    timestampIso: new Date().toISOString(),
    actorLabel: caller.actorLabel,
    isDemoMock: true,
    ...entry,
    orgId: caller.orgId,
  });
  if (runtimeCmsAuditLog.length > 40) {
    runtimeCmsAuditLog.length = 40;
  }
}

function buildInitialPropertyCmsRecord(
  orgId: string,
  property: PropertySummaryDto,
  actorLabel: string,
): CmsPropertyContentRecordDto {
  const settings = runtimePropertySettings.find(
    (s) => s.orgId === orgId && s.propertyId === property.id,
  );
  const propertyRooms = runtimeRooms.filter(
    (room) => room.orgId === orgId && room.propertyId === property.id,
  );

  const seenCategories = new Map<string, CmsRoomCategoryPresentationDto>();
  propertyRooms.forEach((room) => {
    const categoryId =
      room.roomCategoryId ||
      `rc_${property.id}_${room.categoryCode.toLowerCase()}`;
    if (seenCategories.has(categoryId)) return;
    const categoryName =
      room.roomCategoryName ||
      `${room.categoryLabel} ${room.coolingLabel}`;
    const slug = categoryName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    seenCategories.set(categoryId, {
      id: categoryId,
      slug,
      name: categoryName,
      sharingLabel: room.categoryLabel,
      coolingLabel: room.coolingLabel,
      occupancyMode: room.occupancyMode ?? "PER_BED",
      shortDescription: `${categoryName} rooms at ${property.name}.`,
      fullDescription: `${categoryName} accommodation configured at ${property.name} in ${property.locality}, ${property.city}.`,
      furnishingDetails: "Bed, mattress, wardrobe, study desk, and chair",
      bathroomType: "Attached or shared washroom",
      includedAmenityCodes: ["WIFI", "CLEANING"],
      monthlyRent: room.monthlyRent,
      securityDeposit: room.depositAmount,
      billingIntervalLabel: "Monthly (per bed)",
      currency: "INR",
      publicationStatus: "DRAFT",
      isFeatured: false,
      sortOrder: seenCategories.size + 1,
      linkedPhysicalRoomCount: 1,
      linkedTotalBeds: room.beds.length,
    });
  });

  const minRent =
    propertyRooms.length > 0
      ? Math.min(...propertyRooms.map((r) => r.monthlyRent))
      : 10000;
  const accommodationType: AccommodationTypeCode = "CO_LIVING";
  const accommodationLabel = ACCOMMODATION_LABELS[accommodationType];
  const nowIso = new Date().toISOString();

  return {
    orgId,
    propertyId: property.id,
    propertyCode: property.code,
    slug: property.slug,
    publicationStatus: "DRAFT",
    hasUnpublishedDraftChanges: true,
    draft: {
      profile: {
        propertyId: property.id,
        propertyCode: property.code,
        slug: property.slug,
        displayName: property.name,
        propertyTypeCode: property.propertyTypeCode,
        propertyTypeLabel: property.propertyTypeCode,
        accommodationType,
        accommodationTypeLabel: accommodationLabel,
        locality: property.locality,
        city: property.city,
        publicAddressNote:
          settings?.addressLine || `${property.locality}, ${property.city}`,
        contactPhone: settings?.contactPhone || "9800000000",
        contactEmail: settings?.contactEmail || "",
        shortDescription: `${property.name} — ${accommodationLabel} residence in ${property.locality}, ${property.city}.`,
        fullDescription: `${property.name} is managed within its organization storefront in ${property.locality}, ${property.city}. Complete profile details and publish when ready.`,
        furnishingSummary:
          "Furnished rooms equipped with beds, mattresses, storage cupboards, and work tables.",
        mealServiceDescription:
          "Property dining or pantry details configurable in website drafts.",
        startingRentNote: `Starting from ₹${minRent.toLocaleString("en-IN")}/month (availability confirmed on inquiry)`,
        billingIntervalLabel: "Monthly (per bed)",
        occupancyModeLabel: "Per bed & room options",
        securityDepositAmount: minRent,
        includedServices: ["Wi-Fi access", "Scheduled housekeeping"],
        additionalCharges: ["Electricity usage as per meter or plan"],
        houseRules: {},
        customRuleHighlights: [],
        amenityCodes: ["WIFI", "CLEANING"],
        amenityHighlights: {},
        isFeatured: false,
        featuredRoomCategoryIds: [],
      },
      roomCategories: Array.from(seenCategories.values()),
      gallery: [],
      seo: {
        metaTitle: `${property.name} — ${accommodationLabel} in ${property.locality}, ${property.city}`,
        metaDescription: `${property.name} managed accommodation in ${property.locality}, ${property.city}. Draft website profile awaiting publication.`,
        ogTitle: `${property.name} | StayNest`,
        ogDescription: `${property.name} in ${property.locality}, ${property.city}.`,
        ogImageSrc: siteSeoConfig.defaultOgImage,
        canonicalPath: `/properties/${property.slug}`,
        noIndex: true,
        homepageMetaTitle: siteSeoConfig.defaultTitle,
        homepageMetaDescription: siteSeoConfig.defaultDescription,
      },
    },
    published: null,
    lastSavedAtIso: nowIso,
    updatedBy: actorLabel,
  };
}

function resolveOrgPropertyCmsRecord(
  orgId: string,
  property: PropertySummaryDto,
  actorLabel: string,
): CmsPropertyContentRecordDto {
  const existing = runtimeCmsProperties.find(
    (c) => c.orgId === orgId && c.propertyId === property.id,
  );
  if (existing) {
    return cloneData(existing);
  }
  return buildInitialPropertyCmsRecord(orgId, property, actorLabel);
}

function ensureOrgPropertyCmsRecord(
  orgId: string,
  property: PropertySummaryDto,
  actorLabel: string,
): CmsPropertyContentRecordDto {
  const existing = runtimeCmsProperties.find(
    (c) => c.orgId === orgId && c.propertyId === property.id,
  );
  if (existing) {
    return existing;
  }

  const created = buildInitialPropertyCmsRecord(orgId, property, actorLabel);
  runtimeCmsProperties.push(created);
  return created;
}

function syncRoomCategoryOperationalMetrics(
  record: CmsPropertyContentRecordDto,
): void {
  const propertyRooms = runtimeRooms.filter(
    (room) =>
      room.orgId === record.orgId && room.propertyId === record.propertyId,
  );
  for (const rc of record.draft.roomCategories) {
    const matchingRooms = propertyRooms.filter(
      (room) =>
        room.roomCategoryId === rc.id ||
        room.roomCategoryName?.toLowerCase() === rc.name.toLowerCase(),
    );
    rc.linkedPhysicalRoomCount = matchingRooms.length;
    rc.linkedTotalBeds = matchingRooms.reduce((sum, r) => sum + r.beds.length, 0);
  }
  record.draft.roomCategories.sort((a, b) => a.sortOrder - b.sortOrder);
  record.draft.gallery.sort((a, b) => a.sortOrder - b.sortOrder);
}

function computeReadinessChecks(
  record: CmsPropertyContentRecordDto,
  homepage: CmsHomepageContentRecordDto,
): CmsReadinessItemDto[] {
  const publishedCoverExists = record.draft.gallery.some(
    (img) =>
      img.association === "PROPERTY" &&
      img.isCover &&
      img.isPublished &&
      img.isPublicApproved &&
      isApprovedPublicMediaUrl(img.src),
  );
  const publishedRoomCategoryExists = record.draft.roomCategories.some(
    (rc) => rc.publicationStatus === "PUBLISHED",
  );
  const seoComplete =
    record.draft.seo.metaTitle.trim().length >= 10 &&
    record.draft.seo.metaDescription.trim().length >= 25 &&
    isApprovedPublicMediaUrl(record.draft.seo.ogImageSrc);

  return [
    {
      id: "ready_hero",
      label: "Homepage hero heading & approved visual configured",
      passed:
        homepage.draft.hero.headline.trim().length > 0 &&
        isApprovedPublicMediaUrl(homepage.draft.hero.heroImage.src),
      sectionTarget: "homepage",
    },
    {
      id: "ready_profile",
      label: "Property public description, location & contact details complete",
      passed:
        record.draft.profile.displayName.trim().length > 0 &&
        record.draft.profile.shortDescription.trim().length >= 12 &&
        record.draft.profile.fullDescription.trim().length >= 24 &&
        indianPhoneSchema.safeParse(record.draft.profile.contactPhone.trim()).success,
      sectionTarget: "property",
    },
    {
      id: "ready_cover",
      label: "Primary published property cover image selected",
      passed: publishedCoverExists,
      sectionTarget: "gallery",
    },
    {
      id: "ready_room_cat",
      label: "At least one room category enabled for public view",
      passed: publishedRoomCategoryExists,
      sectionTarget: "room-categories",
    },
    {
      id: "ready_amenities",
      label: "Property amenities selected for public highlights",
      passed: record.draft.profile.amenityCodes.length > 0,
      sectionTarget: "amenities",
    },
    {
      id: "ready_seo",
      label: "SEO meta title, description & Open Graph image valid",
      passed: seoComplete,
      sectionTarget: "seo",
    },
  ];
}

function buildWorkspaceSnapshot(
  caller: VerifiedCallerContext,
  property: PropertySummaryDto,
): OwnerCmsWorkspaceDto {
  hydrateRuntimeStore();
  const propertyCms = resolveOrgPropertyCmsRecord(
    caller.orgId,
    property,
    caller.actorLabel,
  );

  syncRoomCategoryOperationalMetrics(propertyCms);
  const opSettings = runtimeOperationalSettings.find(
    (o) => o.orgId === caller.orgId && o.propertyId === property.id,
  );

  const homepageRecord = getCmsHomepageForOrg(caller.orgId);

  return {
    property: cloneData(property),
    homepage: cloneData(homepageRecord),
    propertyCms: cloneData(propertyCms),
    availableAmenities: cloneData(
      MOCK_PUBLIC_AMENITIES.filter((a) => a.isActive).sort(
        (a, b) => a.sortOrder - b.sortOrder,
      ),
    ),
    approvedLibraryAssets: cloneData([...APPROVED_PUBLIC_IMAGE_ASSETS]),
    operationalMealServiceEnabled: opSettings?.mealsServiceEnabled ?? true,
    readinessChecks: computeReadinessChecks(propertyCms, homepageRecord),
    auditHistory: cloneData(
      runtimeCmsAuditLog.filter(
        (entry) =>
          entry.orgId === caller.orgId &&
          (!entry.propertyId || entry.propertyId === property.id),
      ),
    ),
  };
}

function enforceCoverUniquenessAndOrder(gallery: CmsGalleryAssetDto[]): void {
  gallery.sort((a, b) => a.sortOrder - b.sortOrder);
  gallery.forEach((item, index) => {
    item.sortOrder = index + 1;
  });

  const covers = gallery.filter((img) => img.isCover);
  if (covers.length > 1) {
    const keepId = covers[0]?.id;
    gallery.forEach((img) => {
      img.isCover = img.id === keepId;
    });
  } else if (covers.length === 0) {
    const fallbackPropertyAsset = gallery.find(
      (img) =>
        img.association === "PROPERTY" &&
        img.isPublished &&
        img.isPublicApproved,
    );
    if (fallbackPropertyAsset) {
      fallbackPropertyAsset.isCover = true;
    }
  }
}

export class MockCmsRepository implements ICmsRepository {
  async getOwnerCmsWorkspace(
    propertyId: string,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>> {
    hydrateRuntimeStore();
    const auth = authorizeCmsAccess(propertyId);
    if (!auth.ok || !auth.property) {
      return buildError(
        auth.ok ? 403 : auth.status,
        auth.ok ? "Unable to verify authorized property context." : auth.message,
      );
    }

    const workspace = buildWorkspaceSnapshot(auth.caller, auth.property);
    return buildSuccess(workspace);
  }

  async saveHomepageDraft(
    input: SaveCmsHomepageDraftInput,
  ): Promise<ApiResponse<CmsHomepageContentRecordDto>> {
    hydrateRuntimeStore();
    const auth = authorizeCmsAccess(input.propertyId);
    if (!auth.ok) {
      return buildError(auth.status, auth.message);
    }
    const { caller } = auth;
    const idempScope = input.propertyId ?? caller.orgId;

    if (input.idempotencyKey) {
      const cached = cmsHomepageIdempotency.get(
        caller,
        "saveHomepageDraft",
        idempScope,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached);
      }
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to save homepage draft right now (simulated failure). Your form inputs are preserved — please retry.",
      );
    }

    const { homepage } = input;
    const fieldErrors: Record<string, string[]> = {};
    if (!homepage.hero.eyebrow.trim()) fieldErrors.eyebrow = ["Hero eyebrow is required"];
    if (!homepage.hero.headline.trim()) fieldErrors.headline = ["Hero heading is required"];
    if (!homepage.hero.subheadline.trim()) {
      fieldErrors.subheadline = ["Hero subtitle is required"];
    }
    if (!homepage.hero.primaryCtaLabel.trim()) {
      fieldErrors.primaryCtaLabel = ["Primary CTA label is required"];
    }
    if (!isApprovedPublicHref(homepage.hero.primaryCtaHref)) {
      fieldErrors.primaryCtaHref = ["Enter a valid public path such as /properties"];
    }
    if (!isApprovedPublicHref(homepage.hero.secondaryCtaHref)) {
      fieldErrors.secondaryCtaHref = ["Enter a valid public anchor or route"];
    }
    if (!isApprovedPublicMediaUrl(homepage.hero.heroImage.src)) {
      fieldErrors.heroImageSrc = [
        "Hero image must be an approved /images/... path or valid https:// image URL.",
      ];
    }
    if (!homepage.hero.heroImage.alt.trim()) {
      fieldErrors.heroImageAlt = ["Hero image alt text is required"];
    }
    if (input.seoMetaTitle !== undefined && input.seoMetaTitle.trim().length < 10) {
      fieldErrors.seoMetaTitle = ["Homepage SEO title must be at least 10 characters"];
    }
    if (
      input.seoMetaDescription !== undefined &&
      input.seoMetaDescription.trim().length < 20
    ) {
      fieldErrors.seoMetaDescription = [
        "Homepage SEO description must be at least 20 characters",
      ];
    }
    if (
      input.seoOgImageSrc !== undefined &&
      !isApprovedPublicMediaUrl(input.seoOgImageSrc)
    ) {
      fieldErrors.seoOgImageSrc = ["Provide a valid approved OG image URL"];
    }

    if (Object.keys(fieldErrors).length > 0) {
      return buildError(422, "Please correct highlighted homepage fields.", fieldErrors);
    }

    let snapshot: CmsHomepageContentRecordDto | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotRecordStore(runtimeCmsHomepageByOrg),
          snapshotArrayStore(runtimeCmsProperties),
          snapshotArrayStore(runtimeCmsAuditLog),
        ],
        () => {
          const homepageRecord = ensureCmsHomepageForOrg(caller.orgId);

          homepageRecord.draft = cloneData(homepage);
          if (input.seoMetaTitle !== undefined) {
            homepageRecord.seoDraft.metaTitle = input.seoMetaTitle.trim();
          }
          if (input.seoMetaDescription !== undefined) {
            homepageRecord.seoDraft.metaDescription =
              input.seoMetaDescription.trim();
          }
          if (input.seoOgImageSrc !== undefined) {
            homepageRecord.seoDraft.ogImageSrc = input.seoOgImageSrc.trim();
          }
          homepageRecord.hasUnpublishedDraftChanges = true;
          homepageRecord.lastSavedAtIso = new Date().toISOString();
          homepageRecord.updatedBy = caller.actorLabel;

          appendCmsAudit(caller, {
            propertyId: auth.property?.id,
            scope: "HOMEPAGE",
            action: "SAVE_DRAFT",
            summary: `Saved Homepage draft ("${homepage.hero.headline.trim()}") — public homepage remains unchanged until published.`,
          });
          persistRuntimeCms();
          snapshot = cloneData(homepageRecord);
        },
      );
    } catch {
      return buildError(
        500,
        "Unable to save homepage draft due to a persistence failure. Changes were rolled back.",
      );
    }

    if (input.idempotencyKey && snapshot) {
      cmsHomepageIdempotency.set(
        caller,
        "saveHomepageDraft",
        idempScope,
        input.idempotencyKey,
        snapshot,
      );
    }
    return buildSuccess(snapshot!);
  }

  async savePropertyProfileDraft(
    input: SaveCmsPropertyProfileDraftInput,
  ): Promise<ApiResponse<CmsPropertyContentRecordDto>> {
    hydrateRuntimeStore();
    const auth = authorizeCmsAccess(input.propertyId);
    if (!auth.ok || !auth.property) {
      return buildError(
        auth.ok ? 403 : auth.status,
        auth.ok ? "Unable to verify authorized property context." : auth.message,
      );
    }
    const { caller, property } = auth;

    if (input.idempotencyKey) {
      const cached = cmsProfileIdempotency.get(
        caller,
        "savePropertyProfileDraft",
        property.id,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached);
      }
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to save property content draft right now (simulated failure). Please retry.",
      );
    }

    const fieldErrors: Record<string, string[]> = {};
    if (!input.displayName.trim()) fieldErrors.displayName = ["Display name is required"];
    if (!input.locality.trim()) fieldErrors.locality = ["Locality is required"];
    if (!input.city.trim()) fieldErrors.city = ["City is required"];
    if (!input.publicAddressNote.trim()) {
      fieldErrors.publicAddressNote = ["Public address note is required"];
    }
    if (!indianPhoneSchema.safeParse(input.contactPhone.trim()).success) {
      fieldErrors.contactPhone = ["Enter a valid 10-digit Indian mobile number"];
    }
    const cleanEmail = input.contactEmail?.trim() ?? "";
    if (cleanEmail && !emailSchema.safeParse(cleanEmail).success) {
      fieldErrors.contactEmail = ["Enter a valid contact email address"];
    }
    if (input.shortDescription.trim().length < 12) {
      fieldErrors.shortDescription = ["Short description must be at least 12 characters"];
    }
    if (input.fullDescription.trim().length < 24) {
      fieldErrors.fullDescription = ["Full description must be at least 24 characters"];
    }

    if (Object.keys(fieldErrors).length > 0) {
      return buildError(422, "Please correct highlighted property fields.", fieldErrors);
    }

    let snapshot: CmsPropertyContentRecordDto | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotRecordStore(runtimeCmsHomepageByOrg),
          snapshotArrayStore(runtimeCmsProperties),
          snapshotArrayStore(runtimeCmsAuditLog),
        ],
        () => {
          const record = ensureOrgPropertyCmsRecord(
            caller.orgId,
            property,
            caller.actorLabel,
          );

          // Preserve immutable identifiers: propertyId, propertyCode, slug, propertyTypeCode
          const profile = record.draft.profile;
          profile.displayName = input.displayName.trim();
          profile.propertyTypeLabel = input.propertyTypeLabel.trim();
          profile.accommodationType = input.accommodationType;
          profile.accommodationTypeLabel =
            ACCOMMODATION_LABELS[input.accommodationType];
          profile.locality = input.locality.trim();
          profile.city = input.city.trim();
          profile.publicAddressNote = input.publicAddressNote.trim();
          profile.contactPhone = input.contactPhone.trim();
          profile.contactEmail = cleanEmail;
          profile.shortDescription = input.shortDescription.trim();
          profile.fullDescription = input.fullDescription.trim();
          profile.furnishingSummary = input.furnishingSummary.trim();
          profile.mealServiceDescription = input.mealServiceDescription.trim();
          profile.startingRentNote = input.startingRentNote.trim();
          profile.includedServices = input.includedServices
            .map((s) => s.trim())
            .filter(Boolean);
          profile.additionalCharges = input.additionalCharges
            .map((s) => s.trim())
            .filter(Boolean);
          profile.houseRules = {
            visitorPolicy: input.houseRules.visitorPolicy?.trim() || undefined,
            entryTiming: input.houseRules.entryTiming?.trim() || undefined,
            foodPolicy: input.houseRules.foodPolicy?.trim() || undefined,
            smokingPolicy: input.houseRules.smokingPolicy?.trim() || undefined,
            cancellationPolicy:
              input.houseRules.cancellationPolicy?.trim() || undefined,
          };
          profile.isFeatured = input.isFeatured;

          record.hasUnpublishedDraftChanges = true;
          record.lastSavedAtIso = new Date().toISOString();
          record.updatedBy = caller.actorLabel;

          appendCmsAudit(caller, {
            propertyId: record.propertyId,
            scope: "PROPERTY",
            action: "SAVE_DRAFT",
            summary: `Saved public property info draft for ${profile.displayName} (${record.slug}).`,
          });
          persistRuntimeCms();
          snapshot = cloneData(record);
        },
      );
    } catch {
      return buildError(
        500,
        "Unable to save property profile draft due to a persistence failure. Changes were rolled back.",
      );
    }

    if (input.idempotencyKey && snapshot) {
      cmsProfileIdempotency.set(
        caller,
        "savePropertyProfileDraft",
        property.id,
        input.idempotencyKey,
        snapshot,
      );
    }
    return buildSuccess(snapshot!);
  }

  async saveRoomCategoryDraft(
    input: SaveCmsRoomCategoryDraftInput,
  ): Promise<ApiResponse<CmsRoomCategoryPresentationDto>> {
    hydrateRuntimeStore();
    const auth = authorizeCmsAccess(input.propertyId);
    if (!auth.ok || !auth.property) {
      return buildError(
        auth.ok ? 403 : auth.status,
        auth.ok ? "Unable to verify authorized property context." : auth.message,
      );
    }
    const { caller, property } = auth;
    const idempScope = `${property.id}:${input.roomCategoryId}`;

    if (input.idempotencyKey) {
      const cached = cmsRoomCatIdempotency.get(
        caller,
        "saveRoomCategoryDraft",
        idempScope,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached);
      }
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to save room category draft right now (simulated failure). Please retry.",
      );
    }

    const fieldErrors: Record<string, string[]> = {};
    if (!input.name.trim()) fieldErrors.name = ["Category display title is required"];
    if (input.shortDescription.trim().length < 10) {
      fieldErrors.shortDescription = ["Short description must be at least 10 characters"];
    }
    if (input.fullDescription.trim().length < 16) {
      fieldErrors.fullDescription = ["Full description must be at least 16 characters"];
    }
    if (!Number.isFinite(input.monthlyRent) || input.monthlyRent < 1000) {
      fieldErrors.monthlyRent = ["Monthly rent must be at least ₹1,000"];
    }
    if (!Number.isFinite(input.securityDeposit) || input.securityDeposit < 0) {
      fieldErrors.securityDeposit = ["Security deposit cannot be negative"];
    }

    if (Object.keys(fieldErrors).length > 0) {
      return buildError(422, "Please fix highlighted room category fields.", fieldErrors);
    }

    const existingRecordCheck = resolveOrgPropertyCmsRecord(
      caller.orgId,
      property,
      caller.actorLabel,
    );
    if (
      !existingRecordCheck.draft.roomCategories.some(
        (rc) => rc.id === input.roomCategoryId,
      )
    ) {
      return buildError(404, "Room category not found for this property.");
    }

    let snapshot: CmsRoomCategoryPresentationDto | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotRecordStore(runtimeCmsHomepageByOrg),
          snapshotArrayStore(runtimeCmsProperties),
          snapshotArrayStore(runtimeCmsAuditLog),
        ],
        () => {
          const record = ensureOrgPropertyCmsRecord(
            caller.orgId,
            property,
            caller.actorLabel,
          );
          const category = record.draft.roomCategories.find(
            (rc) => rc.id === input.roomCategoryId,
          )!;

          // Preserve immutable id & slug; operational physical room / bed allocations remain untouched
          category.name = input.name.trim();
          category.shortDescription = input.shortDescription.trim();
          category.fullDescription = input.fullDescription.trim();
          category.furnishingDetails = input.furnishingDetails.trim();
          category.bathroomType = input.bathroomType.trim();
          category.includedAmenityCodes = Array.from(
            new Set(input.includedAmenityCodes),
          );
          category.monthlyRent = Math.round(input.monthlyRent);
          category.securityDeposit = Math.round(input.securityDeposit);
          category.publicationStatus = input.publicationStatus;
          category.isFeatured = input.isFeatured;
          category.sortOrder = Math.max(1, Math.round(input.sortOrder));

          syncRoomCategoryOperationalMetrics(record);
          record.hasUnpublishedDraftChanges = true;
          record.lastSavedAtIso = new Date().toISOString();
          record.updatedBy = caller.actorLabel;

          appendCmsAudit(caller, {
            propertyId: record.propertyId,
            scope: "ROOM_CATEGORY",
            action: "SAVE_DRAFT",
            summary: `Updated draft presentation for "${category.name}" (${category.publicationStatus}).`,
          });
          persistRuntimeCms();
          snapshot = cloneData(category);
        },
      );
    } catch {
      return buildError(
        500,
        "Unable to save room category draft due to a persistence failure. Changes were rolled back.",
      );
    }

    if (input.idempotencyKey && snapshot) {
      cmsRoomCatIdempotency.set(
        caller,
        "saveRoomCategoryDraft",
        idempScope,
        input.idempotencyKey,
        snapshot,
      );
    }
    return buildSuccess(snapshot!);
  }

  async saveGalleryAsset(
    input: SaveCmsGalleryAssetInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>> {
    hydrateRuntimeStore();
    const auth = authorizeCmsAccess(input.propertyId);
    if (!auth.ok || !auth.property) {
      return buildError(
        auth.ok ? 403 : auth.status,
        auth.ok ? "Unable to verify authorized property context." : auth.message,
      );
    }
    const { caller, property } = auth;
    const idempScope = `${property.id}:${input.assetId ?? "new"}`;

    if (input.idempotencyKey) {
      const cached = cmsGalleryIdempotency.get(
        caller,
        "saveGalleryAsset",
        idempScope,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached);
      }
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to save gallery image right now (simulated failure). Please retry.",
      );
    }

    const fieldErrors: Record<string, string[]> = {};
    if (!isApprovedPublicMediaUrl(input.src)) {
      fieldErrors.src = [
        "Enter an approved /images/... path or valid https:// image URL (unsafe or private URLs are blocked).",
      ];
    }
    if (!input.alt.trim()) fieldErrors.alt = ["Alt text is required for accessibility"];
    if (!input.caption.trim()) fieldErrors.caption = ["Caption is required"];
    if (
      (input.association === "ROOM_CATEGORY" || input.association === "ROOM") &&
      !input.roomCategoryId?.trim()
    ) {
      fieldErrors.roomCategoryId = ["Select the room category this photo represents"];
    }
    if (input.association === "ROOM" && input.isPublished && !input.isPublicApproved) {
      fieldErrors.isPublicApproved = [
        "Physical room photos must be explicitly flagged as public-approved before publishing.",
      ];
    }
    if (input.isCover && input.association !== "PROPERTY") {
      fieldErrors.isCover = [
        "Only property-level gallery images can be designated as the primary property cover.",
      ];
    }
    if (input.isCover && (!input.isPublished || !input.isPublicApproved)) {
      fieldErrors.isCover = [
        "Primary cover photo must be public-approved and marked as published.",
      ];
    }

    if (Object.keys(fieldErrors).length > 0) {
      return buildError(422, "Please fix gallery image details.", fieldErrors);
    }

    const preCheckRecord = resolveOrgPropertyCmsRecord(
      caller.orgId,
      property,
      caller.actorLabel,
    );
    if (
      input.assetId &&
      !preCheckRecord.draft.gallery.some((img) => img.id === input.assetId)
    ) {
      return buildError(404, "Gallery image not found.");
    }

    const now = new Date().toISOString();
    const cleanSrc = input.src.trim();

    let snapshot: CmsGalleryAssetDto[] | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotRecordStore(runtimeCmsHomepageByOrg),
          snapshotArrayStore(runtimeCmsProperties),
          snapshotArrayStore(runtimeCmsAuditLog),
        ],
        () => {
          const record = ensureOrgPropertyCmsRecord(
            caller.orgId,
            property,
            caller.actorLabel,
          );

          if (input.assetId) {
            const existing = record.draft.gallery.find(
              (img) => img.id === input.assetId,
            )!;
            existing.src = cleanSrc;
            existing.alt = input.alt.trim();
            existing.caption = input.caption.trim();
            existing.association = input.association;
            existing.roomCategoryId =
              input.association === "PROPERTY"
                ? undefined
                : input.roomCategoryId?.trim();
            existing.roomNoLabel =
              input.association === "ROOM"
                ? input.roomNoLabel?.trim() || undefined
                : undefined;
            existing.isPublicApproved = input.isPublicApproved;
            existing.isPublished = input.isPublished;
            if (input.isCover) {
              record.draft.gallery.forEach((item) => {
                item.isCover = item.id === existing.id;
              });
            } else {
              existing.isCover = false;
            }
            if (input.sortOrder !== undefined) {
              existing.sortOrder = Math.max(1, input.sortOrder);
            }
            existing.updatedAtIso = now;
          } else {
            const newAsset: CmsGalleryAssetDto = {
              id: generateRequestId("CMSIMG"),
              propertyId: record.propertyId,
              src: cleanSrc,
              alt: input.alt.trim(),
              caption: input.caption.trim(),
              association: input.association,
              roomCategoryId:
                input.association === "PROPERTY"
                  ? undefined
                  : input.roomCategoryId?.trim(),
              roomNoLabel:
                input.association === "ROOM"
                  ? input.roomNoLabel?.trim() || undefined
                  : undefined,
              isPublicApproved: input.isPublicApproved,
              isCover: input.isCover,
              sortOrder: input.sortOrder ?? record.draft.gallery.length + 1,
              isPublished: input.isPublished,
              width: 1200,
              height: 900,
              updatedAtIso: now,
            };
            if (newAsset.isCover) {
              record.draft.gallery.forEach((item) => {
                item.isCover = false;
              });
            }
            record.draft.gallery.push(newAsset);
          }

          enforceCoverUniquenessAndOrder(record.draft.gallery);
          record.hasUnpublishedDraftChanges = true;
          record.lastSavedAtIso = now;
          record.updatedBy = caller.actorLabel;

          appendCmsAudit(caller, {
            propertyId: record.propertyId,
            scope: "GALLERY",
            action: "GALLERY_UPDATE",
            summary: `${input.assetId ? "Updated" : "Added"} gallery asset "${input.caption.trim()}" (${input.association}).`,
          });
          persistRuntimeCms();
          snapshot = cloneData(record.draft.gallery);
        },
      );
    } catch {
      return buildError(
        500,
        "Unable to save gallery image due to a persistence failure. Changes were rolled back.",
      );
    }

    if (input.idempotencyKey && snapshot) {
      cmsGalleryIdempotency.set(
        caller,
        "saveGalleryAsset",
        idempScope,
        input.idempotencyKey,
        snapshot,
      );
    }
    return buildSuccess(snapshot!);
  }

  async reorderGalleryAssets(
    input: ReorderCmsGalleryInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>> {
    hydrateRuntimeStore();
    const auth = authorizeCmsAccess(input.propertyId);
    if (!auth.ok || !auth.property) {
      return buildError(
        auth.ok ? 403 : auth.status,
        auth.ok ? "Unable to verify authorized property context." : auth.message,
      );
    }
    const { caller, property } = auth;

    if (input.idempotencyKey) {
      const cached = cmsGalleryIdempotency.get(
        caller,
        "reorderGalleryAssets",
        property.id,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached);
      }
    }

    let snapshot: CmsGalleryAssetDto[] | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotRecordStore(runtimeCmsHomepageByOrg),
          snapshotArrayStore(runtimeCmsProperties),
          snapshotArrayStore(runtimeCmsAuditLog),
        ],
        () => {
          const record = ensureOrgPropertyCmsRecord(
            caller.orgId,
            property,
            caller.actorLabel,
          );
          const orderMap = new Map<string, number>();
          input.orderedAssetIds.forEach((id, idx) => orderMap.set(id, idx + 1));

          record.draft.gallery.forEach((img, idx) => {
            img.sortOrder =
              orderMap.get(img.id) ?? input.orderedAssetIds.length + idx + 1;
          });

          enforceCoverUniquenessAndOrder(record.draft.gallery);
          record.hasUnpublishedDraftChanges = true;
          record.lastSavedAtIso = new Date().toISOString();
          record.updatedBy = caller.actorLabel;

          appendCmsAudit(caller, {
            propertyId: record.propertyId,
            scope: "GALLERY",
            action: "GALLERY_UPDATE",
            summary: "Reordered property photo gallery assets (saved as draft).",
          });
          persistRuntimeCms();
          snapshot = cloneData(record.draft.gallery);
        },
      );
    } catch {
      return buildError(
        500,
        "Unable to reorder gallery images due to a persistence failure. Changes were rolled back.",
      );
    }

    if (input.idempotencyKey && snapshot) {
      cmsGalleryIdempotency.set(
        caller,
        "reorderGalleryAssets",
        property.id,
        input.idempotencyKey,
        snapshot,
      );
    }
    return buildSuccess(snapshot!);
  }

  async setGalleryCoverAsset(
    input: SetCmsGalleryCoverInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>> {
    hydrateRuntimeStore();
    const auth = authorizeCmsAccess(input.propertyId);
    if (!auth.ok || !auth.property) {
      return buildError(
        auth.ok ? 403 : auth.status,
        auth.ok ? "Unable to verify authorized property context." : auth.message,
      );
    }
    const { caller, property } = auth;
    const idempScope = `${property.id}:${input.assetId}`;

    if (input.idempotencyKey) {
      const cached = cmsGalleryIdempotency.get(
        caller,
        "setGalleryCoverAsset",
        idempScope,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached);
      }
    }

    const preRecord = resolveOrgPropertyCmsRecord(
      caller.orgId,
      property,
      caller.actorLabel,
    );
    const targetCheck = preRecord.draft.gallery.find(
      (img) => img.id === input.assetId,
    );
    if (!targetCheck) return buildError(404, "Gallery image not found.");
    if (targetCheck.association !== "PROPERTY") {
      return buildError(
        422,
        "Only property-level images can be set as the primary property cover.",
      );
    }
    if (!targetCheck.isPublicApproved) {
      return buildError(
        422,
        "Image must be marked as public-approved before becoming property cover.",
      );
    }

    let snapshot: CmsGalleryAssetDto[] | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotRecordStore(runtimeCmsHomepageByOrg),
          snapshotArrayStore(runtimeCmsProperties),
          snapshotArrayStore(runtimeCmsAuditLog),
        ],
        () => {
          const record = ensureOrgPropertyCmsRecord(
            caller.orgId,
            property,
            caller.actorLabel,
          );
          const target = record.draft.gallery.find(
            (img) => img.id === input.assetId,
          )!;
          target.isPublished = true;
          record.draft.gallery.forEach((img) => {
            img.isCover = img.id === target.id;
          });
          enforceCoverUniquenessAndOrder(record.draft.gallery);
          record.hasUnpublishedDraftChanges = true;
          record.lastSavedAtIso = new Date().toISOString();
          record.updatedBy = caller.actorLabel;

          appendCmsAudit(caller, {
            propertyId: record.propertyId,
            scope: "GALLERY",
            action: "GALLERY_UPDATE",
            summary: `Set "${target.caption}" as primary property cover image (saved as draft).`,
          });
          persistRuntimeCms();
          snapshot = cloneData(record.draft.gallery);
        },
      );
    } catch {
      return buildError(
        500,
        "Unable to update gallery cover image due to a persistence failure. Changes were rolled back.",
      );
    }

    if (input.idempotencyKey && snapshot) {
      cmsGalleryIdempotency.set(
        caller,
        "setGalleryCoverAsset",
        idempScope,
        input.idempotencyKey,
        snapshot,
      );
    }
    return buildSuccess(snapshot!);
  }

  async removeGalleryAsset(
    input: RemoveCmsGalleryAssetInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>> {
    hydrateRuntimeStore();
    const auth = authorizeCmsAccess(input.propertyId);
    if (!auth.ok || !auth.property) {
      return buildError(
        auth.ok ? 403 : auth.status,
        auth.ok ? "Unable to verify authorized property context." : auth.message,
      );
    }
    const { caller, property } = auth;
    const idempScope = `${property.id}:${input.assetId}`;

    if (input.idempotencyKey) {
      const cached = cmsGalleryIdempotency.get(
        caller,
        "removeGalleryAsset",
        idempScope,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached);
      }
    }

    const preRecord = resolveOrgPropertyCmsRecord(
      caller.orgId,
      property,
      caller.actorLabel,
    );
    const targetCheck = preRecord.draft.gallery.find(
      (img) => img.id === input.assetId,
    );
    if (!targetCheck) return buildError(404, "Gallery image not found.");

    const remainingPublishedPropertyImages = preRecord.draft.gallery.filter(
      (img) =>
        img.id !== targetCheck.id &&
        img.association === "PROPERTY" &&
        img.isPublished &&
        img.isPublicApproved,
    );

    if (
      targetCheck.association === "PROPERTY" &&
      remainingPublishedPropertyImages.length === 0
    ) {
      return buildError(
        422,
        "At least one published property-level image must remain so the property never loses its fallback cover.",
      );
    }

    let snapshot: CmsGalleryAssetDto[] | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotRecordStore(runtimeCmsHomepageByOrg),
          snapshotArrayStore(runtimeCmsProperties),
          snapshotArrayStore(runtimeCmsAuditLog),
        ],
        () => {
          const record = ensureOrgPropertyCmsRecord(
            caller.orgId,
            property,
            caller.actorLabel,
          );
          const target = record.draft.gallery.find(
            (img) => img.id === input.assetId,
          )!;
          record.draft.gallery = record.draft.gallery.filter(
            (img) => img.id !== target.id,
          );
          enforceCoverUniquenessAndOrder(record.draft.gallery);
          record.hasUnpublishedDraftChanges = true;
          record.lastSavedAtIso = new Date().toISOString();
          record.updatedBy = caller.actorLabel;

          appendCmsAudit(caller, {
            propertyId: record.propertyId,
            scope: "GALLERY",
            action: "GALLERY_UPDATE",
            summary: `Removed gallery image "${target.caption}" from draft.`,
          });
          persistRuntimeCms();
          snapshot = cloneData(record.draft.gallery);
        },
      );
    } catch {
      return buildError(
        500,
        "Unable to remove gallery image due to a persistence failure. Changes were rolled back.",
      );
    }

    if (input.idempotencyKey && snapshot) {
      cmsGalleryIdempotency.set(
        caller,
        "removeGalleryAsset",
        idempScope,
        input.idempotencyKey,
        snapshot,
      );
    }
    return buildSuccess(snapshot!);
  }

  async saveAmenitiesDraft(
    input: SaveCmsAmenitiesDraftInput,
  ): Promise<ApiResponse<CmsPropertyContentRecordDto>> {
    hydrateRuntimeStore();
    const auth = authorizeCmsAccess(input.propertyId);
    if (!auth.ok || !auth.property) {
      return buildError(
        auth.ok ? 403 : auth.status,
        auth.ok ? "Unable to verify authorized property context." : auth.message,
      );
    }
    const { caller, property } = auth;

    if (input.idempotencyKey) {
      const cached = cmsProfileIdempotency.get(
        caller,
        "saveAmenitiesDraft",
        property.id,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached);
      }
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to save amenities and facilities draft right now (simulated failure).",
      );
    }

    const validAmenityCodes = new Set(
      MOCK_PUBLIC_AMENITIES.filter((a) => a.isActive).map((a) => a.code),
    );
    const cleanedCodes = Array.from(
      new Set(input.amenityCodes.filter((code) => validAmenityCodes.has(code))),
    );
    if (cleanedCodes.length === 0) {
      return buildError(
        422,
        "Select at least one active public amenity to display on the property page.",
        { amenityCodes: ["Select at least one amenity"] },
      );
    }

    let snapshot: CmsPropertyContentRecordDto | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotRecordStore(runtimeCmsHomepageByOrg),
          snapshotArrayStore(runtimeCmsProperties),
          snapshotArrayStore(runtimeCmsAuditLog),
        ],
        () => {
          const record = ensureOrgPropertyCmsRecord(
            caller.orgId,
            property,
            caller.actorLabel,
          );
          record.draft.profile.amenityCodes = cleanedCodes;
          record.draft.profile.amenityHighlights = Object.fromEntries(
            Object.entries(input.amenityHighlights)
              .filter(
                ([code, text]) =>
                  validAmenityCodes.has(code) && text.trim().length > 0,
              )
              .map(([code, text]) => [code, text.trim()]),
          );
          record.draft.profile.featuredRoomCategoryIds =
            input.featuredRoomCategoryIds.filter((id) =>
              record.draft.roomCategories.some((rc) => rc.id === id),
            );
          record.draft.profile.customRuleHighlights = input.customRuleHighlights
            .filter(
              (r) => r.title.trim().length > 0 && r.summary.trim().length > 0,
            )
            .map((r) => ({
              id: r.id || generateRequestId("RULE"),
              title: r.title.trim(),
              summary: r.summary.trim(),
              isPublished: r.isPublished,
            }));

          record.hasUnpublishedDraftChanges = true;
          record.lastSavedAtIso = new Date().toISOString();
          record.updatedBy = caller.actorLabel;

          appendCmsAudit(caller, {
            propertyId: record.propertyId,
            scope: "PROPERTY",
            action: "SAVE_DRAFT",
            summary: `Updated draft amenities (${cleanedCodes.length} active) & public facility highlights.`,
          });
          persistRuntimeCms();
          snapshot = cloneData(record);
        },
      );
    } catch {
      return buildError(
        500,
        "Unable to save amenities draft due to a persistence failure. Changes were rolled back.",
      );
    }

    if (input.idempotencyKey && snapshot) {
      cmsProfileIdempotency.set(
        caller,
        "saveAmenitiesDraft",
        property.id,
        input.idempotencyKey,
        snapshot,
      );
    }
    return buildSuccess(snapshot!);
  }

  async saveSeoDraft(
    input: SaveCmsSeoDraftInput,
  ): Promise<ApiResponse<CmsSeoMetadataDto>> {
    hydrateRuntimeStore();
    const auth = authorizeCmsAccess(input.propertyId);
    if (!auth.ok || !auth.property) {
      return buildError(
        auth.ok ? 403 : auth.status,
        auth.ok ? "Unable to verify authorized property context." : auth.message,
      );
    }
    const { caller, property } = auth;

    if (input.idempotencyKey) {
      const cached = cmsSeoIdempotency.get(
        caller,
        "saveSeoDraft",
        property.id,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached);
      }
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to save SEO metadata draft right now (simulated failure). Please retry.",
      );
    }

    const fieldErrors: Record<string, string[]> = {};
    if (input.metaTitle.trim().length < 10) {
      fieldErrors.metaTitle = ["Meta title must be at least 10 characters"];
    }
    if (input.metaDescription.trim().length < 25) {
      fieldErrors.metaDescription = ["Meta description must be at least 25 characters"];
    }
    if (input.ogTitle.trim().length < 10) {
      fieldErrors.ogTitle = ["Open Graph title must be at least 10 characters"];
    }
    if (input.ogDescription.trim().length < 25) {
      fieldErrors.ogDescription = ["Open Graph description must be at least 25 characters"];
    }
    if (!isApprovedPublicMediaUrl(input.ogImageSrc)) {
      fieldErrors.ogImageSrc = ["Select a valid approved public image URL"];
    }

    if (Object.keys(fieldErrors).length > 0) {
      return buildError(422, "Please fix highlighted SEO fields.", fieldErrors);
    }

    let snapshot: CmsSeoMetadataDto | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotRecordStore(runtimeCmsHomepageByOrg),
          snapshotArrayStore(runtimeCmsProperties),
          snapshotArrayStore(runtimeCmsAuditLog),
        ],
        () => {
          const record = ensureOrgPropertyCmsRecord(
            caller.orgId,
            property,
            caller.actorLabel,
          );
          // Preserve immutable canonical path derived from immutable property slug
          record.draft.seo = {
            ...record.draft.seo,
            metaTitle: input.metaTitle.trim(),
            metaDescription: input.metaDescription.trim(),
            ogTitle: input.ogTitle.trim(),
            ogDescription: input.ogDescription.trim(),
            ogImageSrc: input.ogImageSrc.trim(),
            canonicalPath: `/properties/${record.slug}`,
            noIndex: input.noIndex,
          };

          record.hasUnpublishedDraftChanges = true;
          record.lastSavedAtIso = new Date().toISOString();
          record.updatedBy = caller.actorLabel;

          appendCmsAudit(caller, {
            propertyId: record.propertyId,
            scope: "SEO",
            action: "SAVE_DRAFT",
            summary: `Saved SEO & Open Graph draft for ${record.slug} (${input.noIndex ? "noindex" : "indexable"}).`,
          });
          persistRuntimeCms();
          snapshot = cloneData(record.draft.seo);
        },
      );
    } catch {
      return buildError(
        500,
        "Unable to save SEO draft due to a persistence failure. Changes were rolled back.",
      );
    }

    if (input.idempotencyKey && snapshot) {
      cmsSeoIdempotency.set(
        caller,
        "saveSeoDraft",
        property.id,
        input.idempotencyKey,
        snapshot,
      );
    }
    return buildSuccess(snapshot!);
  }

  async publishContent(
    input: PublishCmsContentInput,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>> {
    hydrateRuntimeStore();
    const auth = authorizeCmsAccess(input.propertyId);
    if (!auth.ok || !auth.property) {
      return buildError(
        auth.ok ? 403 : auth.status,
        auth.ok ? "Unable to verify authorized property context." : auth.message,
      );
    }
    const { caller, property } = auth;
    const scope = input.scope ?? "ALL";
    const idempScope = `${property.id}:${scope}`;

    if (input.idempotencyKey) {
      const cached = cmsWorkspaceIdempotency.get(
        caller,
        "publishContent",
        idempScope,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached);
      }
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Publishing failed due to a temporary service interruption (simulated failure). Your draft remains intact — please retry.",
      );
    }

    const preRecord = resolveOrgPropertyCmsRecord(
      caller.orgId,
      property,
      caller.actorLabel,
    );
    const preHomepage = getCmsHomepageForOrg(caller.orgId);
    const readiness = computeReadinessChecks(preRecord, preHomepage);
    const failedRequired = readiness.filter((item) => {
      if (scope === "HOMEPAGE") return item.id === "ready_hero";
      if (scope === "PROPERTY") return item.id !== "ready_hero";
      return true;
    });
    const blockingErrors = failedRequired.filter((item) => !item.passed);
    if (blockingErrors.length > 0) {
      return buildError(
        422,
        `Cannot publish yet: ${blockingErrors.map((b) => b.label).join("; ")}`,
      );
    }

    const now = new Date().toISOString();
    let workspace: OwnerCmsWorkspaceDto | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotRecordStore(runtimeCmsHomepageByOrg),
          snapshotArrayStore(runtimeCmsProperties),
          snapshotArrayStore(runtimeCmsAuditLog),
        ],
        () => {
          const record = ensureOrgPropertyCmsRecord(
            caller.orgId,
            property,
            caller.actorLabel,
          );
          const homepageRecord = ensureCmsHomepageForOrg(caller.orgId);

          if (scope === "HOMEPAGE" || scope === "ALL") {
            homepageRecord.published = cloneData(homepageRecord.draft);
            homepageRecord.seoPublished = cloneData(homepageRecord.seoDraft);
            homepageRecord.publicationStatus = "PUBLISHED";
            homepageRecord.hasUnpublishedDraftChanges = false;
            homepageRecord.lastPublishedAtIso = now;
            homepageRecord.updatedBy = caller.actorLabel;
          }

          if (scope === "PROPERTY" || scope === "ALL") {
            syncRoomCategoryOperationalMetrics(record);
            enforceCoverUniquenessAndOrder(record.draft.gallery);
            record.published = cloneData(record.draft);
            record.publicationStatus = "PUBLISHED";
            record.hasUnpublishedDraftChanges = false;
            record.lastPublishedAtIso = now;
            record.updatedBy = caller.actorLabel;
          }

          appendCmsAudit(caller, {
            propertyId: record.propertyId,
            scope: "PUBLICATION",
            action: "PUBLISH",
            summary: `Published ${scope.toLowerCase()} CMS updates for ${record.draft.profile.displayName}${input.reason?.trim() ? ` (${input.reason.trim()})` : ""}.`,
          });
          persistRuntimeCms();
          workspace = buildWorkspaceSnapshot(caller, property);
        },
      );
    } catch {
      return buildError(
        500,
        "Unable to publish CMS content due to a persistence failure. Changes were rolled back.",
      );
    }

    if (input.idempotencyKey && workspace) {
      cmsWorkspaceIdempotency.set(
        caller,
        "publishContent",
        idempScope,
        input.idempotencyKey,
        workspace,
      );
    }
    return buildSuccess(workspace!);
  }

  async unpublishProperty(
    input: UnpublishCmsPropertyInput,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>> {
    hydrateRuntimeStore();
    const auth = authorizeCmsAccess(input.propertyId);
    if (!auth.ok || !auth.property) {
      return buildError(
        auth.ok ? 403 : auth.status,
        auth.ok ? "Unable to verify authorized property context." : auth.message,
      );
    }
    const { caller, property } = auth;

    if (input.idempotencyKey) {
      const cached = cmsWorkspaceIdempotency.get(
        caller,
        "unpublishProperty",
        property.id,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached);
      }
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to unpublish listing right now (simulated failure). Please retry.",
      );
    }

    let workspace: OwnerCmsWorkspaceDto | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotRecordStore(runtimeCmsHomepageByOrg),
          snapshotArrayStore(runtimeCmsProperties),
          snapshotArrayStore(runtimeCmsAuditLog),
        ],
        () => {
          const record = ensureOrgPropertyCmsRecord(
            caller.orgId,
            property,
            caller.actorLabel,
          );
          // Hide public listing cleanly without altering operational rooms, beds, bookings, residents, or Prompt 23 settings.
          record.publicationStatus = "UNPUBLISHED";
          record.lastSavedAtIso = new Date().toISOString();
          record.updatedBy = caller.actorLabel;

          appendCmsAudit(caller, {
            propertyId: record.propertyId,
            scope: "PUBLICATION",
            action: "UNPUBLISH",
            summary: `Unpublished ${record.draft.profile.displayName} from public discovery${input.reason?.trim() ? ` (${input.reason.trim()})` : ""}. Operational rooms & residents untouched.`,
          });
          persistRuntimeCms();
          workspace = buildWorkspaceSnapshot(caller, property);
        },
      );
    } catch {
      return buildError(
        500,
        "Unable to unpublish listing due to a persistence failure. Changes were rolled back.",
      );
    }

    if (input.idempotencyKey && workspace) {
      cmsWorkspaceIdempotency.set(
        caller,
        "unpublishProperty",
        property.id,
        input.idempotencyKey,
        workspace,
      );
    }
    return buildSuccess(workspace!);
  }

  async discardDraftChanges(
    input: DiscardCmsDraftInput,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>> {
    hydrateRuntimeStore();
    const auth = authorizeCmsAccess(input.propertyId);
    if (!auth.ok || !auth.property) {
      return buildError(
        auth.ok ? 403 : auth.status,
        auth.ok ? "Unable to verify authorized property context." : auth.message,
      );
    }
    const { caller, property } = auth;
    const scope = input.scope ?? "ALL";
    const now = new Date().toISOString();

    let workspace: OwnerCmsWorkspaceDto | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotRecordStore(runtimeCmsHomepageByOrg),
          snapshotArrayStore(runtimeCmsProperties),
          snapshotArrayStore(runtimeCmsAuditLog),
        ],
        () => {
          const record = ensureOrgPropertyCmsRecord(
            caller.orgId,
            property,
            caller.actorLabel,
          );
          const homepageRecord = ensureCmsHomepageForOrg(caller.orgId);

          if (scope === "HOMEPAGE" || scope === "ALL") {
            homepageRecord.draft = cloneData(homepageRecord.published);
            homepageRecord.seoDraft = cloneData(homepageRecord.seoPublished);
            homepageRecord.hasUnpublishedDraftChanges = false;
            homepageRecord.lastSavedAtIso = now;
            homepageRecord.updatedBy = caller.actorLabel;
          }

          if ((scope === "PROPERTY" || scope === "ALL") && record.published) {
            record.draft = cloneData(record.published);
            record.hasUnpublishedDraftChanges = false;
            record.lastSavedAtIso = now;
            record.updatedBy = caller.actorLabel;
          }

          appendCmsAudit(caller, {
            propertyId: record.propertyId,
            scope: "PUBLICATION",
            action: "DISCARD_DRAFT",
            summary: `Discarded unpublished ${scope.toLowerCase()} draft changes for ${record.draft.profile.displayName}.`,
          });
          persistRuntimeCms();
          workspace = buildWorkspaceSnapshot(caller, property);
        },
      );
    } catch {
      return buildError(
        500,
        "Unable to discard CMS draft changes due to a persistence failure. Changes were rolled back.",
      );
    }

    return buildSuccess(workspace!);
  }
}
