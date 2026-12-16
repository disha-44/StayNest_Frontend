import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import {
  APPROVED_PUBLIC_IMAGE_ASSETS,
  isApprovedPublicHref,
  isApprovedPublicMediaUrl,
} from "@/lib/validations/cms";
import { emailSchema, indianPhoneSchema } from "@/lib/validations/common";
import { MOCK_PUBLIC_AMENITIES } from "@/mock/data/public/public-amenities";
import {
  DEFAULT_DEMO_ORG_ID,
  getCmsHomepageForOrg,
  hydrateRuntimeStore,
  persistRuntimeCms,
  runtimeCmsAuditLog,
  runtimeCmsProperties,
  runtimeOperationalSettings,
  runtimeProperties,
  runtimeRooms,
} from "@/mock/repositories/booking-inventory-store";
import type { ICmsRepository } from "@/mock/repositories/interfaces";
import type { ApiResponse } from "@/types/api";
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

const OWNER_ACTOR = "Vikram Chatterjee (Owner · Demo)";

const processedHomepageMutations = new Map<string, CmsHomepageContentRecordDto>();
const processedProfileMutations = new Map<string, CmsPropertyContentRecordDto>();
const processedRoomCatMutations = new Map<string, CmsRoomCategoryPresentationDto>();
const processedGalleryMutations = new Map<string, CmsGalleryAssetDto[]>();
const processedSeoMutations = new Map<string, CmsSeoMetadataDto>();
const processedWorkspaceMutations = new Map<string, OwnerCmsWorkspaceDto>();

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
  entry: Omit<
    CmsAuditEntryDto,
    "id" | "orgId" | "timestampIso" | "actorLabel" | "isDemoMock"
  > & { orgId?: string },
): void {
  const resolvedOrgId =
    entry.orgId ??
    (entry.propertyId
      ? runtimeProperties.find((p) => p.id === entry.propertyId)?.orgId
      : undefined) ??
    DEFAULT_DEMO_ORG_ID;
  runtimeCmsAuditLog.unshift({
    id: generateRequestId("CMSAUD"),
    timestampIso: new Date().toISOString(),
    actorLabel: OWNER_ACTOR,
    isDemoMock: true,
    ...entry,
    orgId: resolvedOrgId,
  });
  if (runtimeCmsAuditLog.length > 40) {
    runtimeCmsAuditLog.length = 40;
  }
}

function syncRoomCategoryOperationalMetrics(
  record: CmsPropertyContentRecordDto,
): void {
  const propertyRooms = runtimeRooms.filter(
    (room) => room.propertyId === record.propertyId,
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

function buildWorkspaceSnapshot(propertyId: string): OwnerCmsWorkspaceDto | null {
  hydrateRuntimeStore();
  const property = runtimeProperties.find((p) => p.id === propertyId);
  const propertyCms = runtimeCmsProperties.find(
    (c) => c.propertyId === propertyId,
  );
  if (!property || !propertyCms) return null;

  syncRoomCategoryOperationalMetrics(propertyCms);
  const opSettings = runtimeOperationalSettings.find(
    (o) => o.propertyId === propertyId,
  );

  const homepageRecord = getCmsHomepageForOrg(property.orgId);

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
          entry.orgId === property.orgId &&
          (!entry.propertyId || entry.propertyId === propertyId),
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
    const workspace = buildWorkspaceSnapshot(propertyId);
    if (!workspace) {
      return buildError(404, "Property CMS workspace not found.");
    }
    return buildSuccess(workspace);
  }

  async saveHomepageDraft(
    input: SaveCmsHomepageDraftInput,
  ): Promise<ApiResponse<CmsHomepageContentRecordDto>> {
    hydrateRuntimeStore();
    if (input.idempotencyKey && processedHomepageMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedHomepageMutations.get(input.idempotencyKey)!);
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

    const orgId =
      (input.propertyId
        ? runtimeProperties.find((p) => p.id === input.propertyId)?.orgId
        : undefined) ?? DEFAULT_DEMO_ORG_ID;
    const homepageRecord = getCmsHomepageForOrg(orgId);

    homepageRecord.draft = cloneData(homepage);
    if (input.seoMetaTitle !== undefined) {
      homepageRecord.seoDraft.metaTitle = input.seoMetaTitle.trim();
    }
    if (input.seoMetaDescription !== undefined) {
      homepageRecord.seoDraft.metaDescription = input.seoMetaDescription.trim();
    }
    if (input.seoOgImageSrc !== undefined) {
      homepageRecord.seoDraft.ogImageSrc = input.seoOgImageSrc.trim();
    }
    homepageRecord.hasUnpublishedDraftChanges = true;
    homepageRecord.lastSavedAtIso = new Date().toISOString();
    homepageRecord.updatedBy = OWNER_ACTOR;

    appendCmsAudit({
      orgId,
      propertyId: input.propertyId,
      scope: "HOMEPAGE",
      action: "SAVE_DRAFT",
      summary: `Saved Homepage draft ("${homepage.hero.headline.trim()}") — public homepage remains unchanged until published.`,
    });
    persistRuntimeCms();

    const snapshot = cloneData(homepageRecord);
    if (input.idempotencyKey) {
      processedHomepageMutations.set(input.idempotencyKey, snapshot);
    }
    return buildSuccess(snapshot);
  }

  async savePropertyProfileDraft(
    input: SaveCmsPropertyProfileDraftInput,
  ): Promise<ApiResponse<CmsPropertyContentRecordDto>> {
    hydrateRuntimeStore();
    if (input.idempotencyKey && processedProfileMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedProfileMutations.get(input.idempotencyKey)!);
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to save property content draft right now (simulated failure). Please retry.",
      );
    }

    const record = runtimeCmsProperties.find((c) => c.propertyId === input.propertyId);
    if (!record) {
      return buildError(404, "Property CMS record not found.");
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

    // Preserve immutable identifiers: propertyId, propertyCode, slug, propertyTypeCode
    const profile = record.draft.profile;
    profile.displayName = input.displayName.trim();
    profile.propertyTypeLabel = input.propertyTypeLabel.trim();
    profile.accommodationType = input.accommodationType;
    profile.accommodationTypeLabel = ACCOMMODATION_LABELS[input.accommodationType];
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
      cancellationPolicy: input.houseRules.cancellationPolicy?.trim() || undefined,
    };
    profile.isFeatured = input.isFeatured;

    record.hasUnpublishedDraftChanges = true;
    record.lastSavedAtIso = new Date().toISOString();
    record.updatedBy = OWNER_ACTOR;

    appendCmsAudit({
      propertyId: record.propertyId,
      scope: "PROPERTY",
      action: "SAVE_DRAFT",
      summary: `Saved public property info draft for ${profile.displayName} (${record.slug}).`,
    });
    persistRuntimeCms();

    const snapshot = cloneData(record);
    if (input.idempotencyKey) {
      processedProfileMutations.set(input.idempotencyKey, snapshot);
    }
    return buildSuccess(snapshot);
  }

  async saveRoomCategoryDraft(
    input: SaveCmsRoomCategoryDraftInput,
  ): Promise<ApiResponse<CmsRoomCategoryPresentationDto>> {
    hydrateRuntimeStore();
    if (input.idempotencyKey && processedRoomCatMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedRoomCatMutations.get(input.idempotencyKey)!);
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to save room category draft right now (simulated failure). Please retry.",
      );
    }

    const record = runtimeCmsProperties.find((c) => c.propertyId === input.propertyId);
    if (!record) return buildError(404, "Property CMS record not found.");

    const category = record.draft.roomCategories.find(
      (rc) => rc.id === input.roomCategoryId,
    );
    if (!category) return buildError(404, "Room category not found for this property.");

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

    // Preserve immutable id & slug; operational physical room / bed allocations remain untouched
    category.name = input.name.trim();
    category.shortDescription = input.shortDescription.trim();
    category.fullDescription = input.fullDescription.trim();
    category.furnishingDetails = input.furnishingDetails.trim();
    category.bathroomType = input.bathroomType.trim();
    category.includedAmenityCodes = Array.from(new Set(input.includedAmenityCodes));
    category.monthlyRent = Math.round(input.monthlyRent);
    category.securityDeposit = Math.round(input.securityDeposit);
    category.publicationStatus = input.publicationStatus;
    category.isFeatured = input.isFeatured;
    category.sortOrder = Math.max(1, Math.round(input.sortOrder));

    syncRoomCategoryOperationalMetrics(record);
    record.hasUnpublishedDraftChanges = true;
    record.lastSavedAtIso = new Date().toISOString();
    record.updatedBy = OWNER_ACTOR;

    appendCmsAudit({
      propertyId: record.propertyId,
      scope: "ROOM_CATEGORY",
      action: "SAVE_DRAFT",
      summary: `Updated draft presentation for "${category.name}" (${category.publicationStatus}).`,
    });
    persistRuntimeCms();

    const snapshot = cloneData(category);
    if (input.idempotencyKey) {
      processedRoomCatMutations.set(input.idempotencyKey, snapshot);
    }
    return buildSuccess(snapshot);
  }

  async saveGalleryAsset(
    input: SaveCmsGalleryAssetInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>> {
    hydrateRuntimeStore();
    if (input.idempotencyKey && processedGalleryMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedGalleryMutations.get(input.idempotencyKey)!);
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to save gallery image right now (simulated failure). Please retry.",
      );
    }

    const record = runtimeCmsProperties.find((c) => c.propertyId === input.propertyId);
    if (!record) return buildError(404, "Property CMS record not found.");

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

    const now = new Date().toISOString();
    const cleanSrc = input.src.trim();

    if (input.assetId) {
      const existing = record.draft.gallery.find((img) => img.id === input.assetId);
      if (!existing) return buildError(404, "Gallery image not found.");

      existing.src = cleanSrc;
      existing.alt = input.alt.trim();
      existing.caption = input.caption.trim();
      existing.association = input.association;
      existing.roomCategoryId =
        input.association === "PROPERTY" ? undefined : input.roomCategoryId?.trim();
      existing.roomNoLabel =
        input.association === "ROOM" ? input.roomNoLabel?.trim() || undefined : undefined;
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
          input.association === "PROPERTY" ? undefined : input.roomCategoryId?.trim(),
        roomNoLabel:
          input.association === "ROOM" ? input.roomNoLabel?.trim() || undefined : undefined,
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
    record.updatedBy = OWNER_ACTOR;

    appendCmsAudit({
      propertyId: record.propertyId,
      scope: "GALLERY",
      action: "GALLERY_UPDATE",
      summary: `${input.assetId ? "Updated" : "Added"} gallery asset "${input.caption.trim()}" (${input.association}).`,
    });
    persistRuntimeCms();

    const snapshot = cloneData(record.draft.gallery);
    if (input.idempotencyKey) {
      processedGalleryMutations.set(input.idempotencyKey, snapshot);
    }
    return buildSuccess(snapshot);
  }

  async reorderGalleryAssets(
    input: ReorderCmsGalleryInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>> {
    hydrateRuntimeStore();
    if (input.idempotencyKey && processedGalleryMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedGalleryMutations.get(input.idempotencyKey)!);
    }
    const record = runtimeCmsProperties.find((c) => c.propertyId === input.propertyId);
    if (!record) return buildError(404, "Property CMS record not found.");

    const orderMap = new Map<string, number>();
    input.orderedAssetIds.forEach((id, idx) => orderMap.set(id, idx + 1));

    record.draft.gallery.forEach((img, idx) => {
      img.sortOrder = orderMap.get(img.id) ?? input.orderedAssetIds.length + idx + 1;
    });

    enforceCoverUniquenessAndOrder(record.draft.gallery);
    record.hasUnpublishedDraftChanges = true;
    record.lastSavedAtIso = new Date().toISOString();
    record.updatedBy = OWNER_ACTOR;

    appendCmsAudit({
      propertyId: record.propertyId,
      scope: "GALLERY",
      action: "GALLERY_UPDATE",
      summary: "Reordered property photo gallery assets (saved as draft).",
    });
    persistRuntimeCms();

    const snapshot = cloneData(record.draft.gallery);
    if (input.idempotencyKey) {
      processedGalleryMutations.set(input.idempotencyKey, snapshot);
    }
    return buildSuccess(snapshot);
  }

  async setGalleryCoverAsset(
    input: SetCmsGalleryCoverInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>> {
    hydrateRuntimeStore();
    if (input.idempotencyKey && processedGalleryMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedGalleryMutations.get(input.idempotencyKey)!);
    }
    const record = runtimeCmsProperties.find((c) => c.propertyId === input.propertyId);
    if (!record) return buildError(404, "Property CMS record not found.");

    const target = record.draft.gallery.find((img) => img.id === input.assetId);
    if (!target) return buildError(404, "Gallery image not found.");
    if (target.association !== "PROPERTY") {
      return buildError(
        422,
        "Only property-level images can be set as the primary property cover.",
      );
    }
    if (!target.isPublicApproved) {
      return buildError(
        422,
        "Image must be marked as public-approved before becoming property cover.",
      );
    }

    target.isPublished = true;
    record.draft.gallery.forEach((img) => {
      img.isCover = img.id === target.id;
    });
    enforceCoverUniquenessAndOrder(record.draft.gallery);
    record.hasUnpublishedDraftChanges = true;
    record.lastSavedAtIso = new Date().toISOString();
    record.updatedBy = OWNER_ACTOR;

    appendCmsAudit({
      propertyId: record.propertyId,
      scope: "GALLERY",
      action: "GALLERY_UPDATE",
      summary: `Set "${target.caption}" as primary property cover image (saved as draft).`,
    });
    persistRuntimeCms();

    const snapshot = cloneData(record.draft.gallery);
    if (input.idempotencyKey) {
      processedGalleryMutations.set(input.idempotencyKey, snapshot);
    }
    return buildSuccess(snapshot);
  }

  async removeGalleryAsset(
    input: RemoveCmsGalleryAssetInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>> {
    hydrateRuntimeStore();
    if (input.idempotencyKey && processedGalleryMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedGalleryMutations.get(input.idempotencyKey)!);
    }
    const record = runtimeCmsProperties.find((c) => c.propertyId === input.propertyId);
    if (!record) return buildError(404, "Property CMS record not found.");

    const target = record.draft.gallery.find((img) => img.id === input.assetId);
    if (!target) return buildError(404, "Gallery image not found.");

    const remainingPublishedPropertyImages = record.draft.gallery.filter(
      (img) =>
        img.id !== target.id &&
        img.association === "PROPERTY" &&
        img.isPublished &&
        img.isPublicApproved,
    );

    if (
      target.association === "PROPERTY" &&
      remainingPublishedPropertyImages.length === 0
    ) {
      return buildError(
        422,
        "At least one published property-level image must remain so the property never loses its fallback cover.",
      );
    }

    record.draft.gallery = record.draft.gallery.filter((img) => img.id !== target.id);
    enforceCoverUniquenessAndOrder(record.draft.gallery);
    record.hasUnpublishedDraftChanges = true;
    record.lastSavedAtIso = new Date().toISOString();
    record.updatedBy = OWNER_ACTOR;

    appendCmsAudit({
      propertyId: record.propertyId,
      scope: "GALLERY",
      action: "GALLERY_UPDATE",
      summary: `Removed gallery image "${target.caption}" from draft.`,
    });
    persistRuntimeCms();

    const snapshot = cloneData(record.draft.gallery);
    if (input.idempotencyKey) {
      processedGalleryMutations.set(input.idempotencyKey, snapshot);
    }
    return buildSuccess(snapshot);
  }

  async saveAmenitiesDraft(
    input: SaveCmsAmenitiesDraftInput,
  ): Promise<ApiResponse<CmsPropertyContentRecordDto>> {
    hydrateRuntimeStore();
    if (input.idempotencyKey && processedProfileMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedProfileMutations.get(input.idempotencyKey)!);
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to save amenities and facilities draft right now (simulated failure).",
      );
    }

    const record = runtimeCmsProperties.find((c) => c.propertyId === input.propertyId);
    if (!record) return buildError(404, "Property CMS record not found.");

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

    record.draft.profile.amenityCodes = cleanedCodes;
    record.draft.profile.amenityHighlights = Object.fromEntries(
      Object.entries(input.amenityHighlights)
        .filter(([code, text]) => validAmenityCodes.has(code) && text.trim().length > 0)
        .map(([code, text]) => [code, text.trim()]),
    );
    record.draft.profile.featuredRoomCategoryIds = input.featuredRoomCategoryIds.filter(
      (id) => record.draft.roomCategories.some((rc) => rc.id === id),
    );
    record.draft.profile.customRuleHighlights = input.customRuleHighlights
      .filter((r) => r.title.trim().length > 0 && r.summary.trim().length > 0)
      .map((r) => ({
        id: r.id || generateRequestId("RULE"),
        title: r.title.trim(),
        summary: r.summary.trim(),
        isPublished: r.isPublished,
      }));

    record.hasUnpublishedDraftChanges = true;
    record.lastSavedAtIso = new Date().toISOString();
    record.updatedBy = OWNER_ACTOR;

    appendCmsAudit({
      propertyId: record.propertyId,
      scope: "PROPERTY",
      action: "SAVE_DRAFT",
      summary: `Updated draft amenities (${cleanedCodes.length} active) & public facility highlights.`,
    });
    persistRuntimeCms();

    const snapshot = cloneData(record);
    if (input.idempotencyKey) {
      processedProfileMutations.set(input.idempotencyKey, snapshot);
    }
    return buildSuccess(snapshot);
  }

  async saveSeoDraft(
    input: SaveCmsSeoDraftInput,
  ): Promise<ApiResponse<CmsSeoMetadataDto>> {
    hydrateRuntimeStore();
    if (input.idempotencyKey && processedSeoMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedSeoMutations.get(input.idempotencyKey)!);
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to save SEO metadata draft right now (simulated failure). Please retry.",
      );
    }

    const record = runtimeCmsProperties.find((c) => c.propertyId === input.propertyId);
    if (!record) return buildError(404, "Property CMS record not found.");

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
    record.updatedBy = OWNER_ACTOR;

    appendCmsAudit({
      propertyId: record.propertyId,
      scope: "SEO",
      action: "SAVE_DRAFT",
      summary: `Saved SEO & Open Graph draft for ${record.slug} (${input.noIndex ? "noindex" : "indexable"}).`,
    });
    persistRuntimeCms();

    const snapshot = cloneData(record.draft.seo);
    if (input.idempotencyKey) {
      processedSeoMutations.set(input.idempotencyKey, snapshot);
    }
    return buildSuccess(snapshot);
  }

  async publishContent(
    input: PublishCmsContentInput,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>> {
    hydrateRuntimeStore();
    if (input.idempotencyKey && processedWorkspaceMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedWorkspaceMutations.get(input.idempotencyKey)!);
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Publishing failed due to a temporary service interruption (simulated failure). Your draft remains intact — please retry.",
      );
    }

    const record = runtimeCmsProperties.find((c) => c.propertyId === input.propertyId);
    if (!record) return buildError(404, "Property CMS record not found.");

    const homepageRecord = getCmsHomepageForOrg(record.orgId);
    const scope = input.scope ?? "ALL";
    const readiness = computeReadinessChecks(record, homepageRecord);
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

    if (scope === "HOMEPAGE" || scope === "ALL") {
      homepageRecord.published = cloneData(homepageRecord.draft);
      homepageRecord.seoPublished = cloneData(homepageRecord.seoDraft);
      homepageRecord.publicationStatus = "PUBLISHED";
      homepageRecord.hasUnpublishedDraftChanges = false;
      homepageRecord.lastPublishedAtIso = now;
      homepageRecord.updatedBy = OWNER_ACTOR;
    }

    if (scope === "PROPERTY" || scope === "ALL") {
      syncRoomCategoryOperationalMetrics(record);
      enforceCoverUniquenessAndOrder(record.draft.gallery);
      record.published = cloneData(record.draft);
      record.publicationStatus = "PUBLISHED";
      record.hasUnpublishedDraftChanges = false;
      record.lastPublishedAtIso = now;
      record.updatedBy = OWNER_ACTOR;
    }

    appendCmsAudit({
      propertyId: record.propertyId,
      scope: "PUBLICATION",
      action: "PUBLISH",
      summary: `Published ${scope.toLowerCase()} CMS updates for ${record.draft.profile.displayName}${input.reason?.trim() ? ` (${input.reason.trim()})` : ""}.`,
    });
    persistRuntimeCms();

    const workspace = buildWorkspaceSnapshot(input.propertyId)!;
    if (input.idempotencyKey) {
      processedWorkspaceMutations.set(input.idempotencyKey, workspace);
    }
    return buildSuccess(workspace);
  }

  async unpublishProperty(
    input: UnpublishCmsPropertyInput,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>> {
    hydrateRuntimeStore();
    if (input.idempotencyKey && processedWorkspaceMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedWorkspaceMutations.get(input.idempotencyKey)!);
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to unpublish listing right now (simulated failure). Please retry.",
      );
    }

    const record = runtimeCmsProperties.find((c) => c.propertyId === input.propertyId);
    if (!record) return buildError(404, "Property CMS record not found.");

    // Hide public listing cleanly without altering operational rooms, beds, bookings, residents, or Prompt 23 settings.
    record.publicationStatus = "UNPUBLISHED";
    record.lastSavedAtIso = new Date().toISOString();
    record.updatedBy = OWNER_ACTOR;

    appendCmsAudit({
      propertyId: record.propertyId,
      scope: "PUBLICATION",
      action: "UNPUBLISH",
      summary: `Unpublished ${record.draft.profile.displayName} from public discovery${input.reason?.trim() ? ` (${input.reason.trim()})` : ""}. Operational rooms & residents untouched.`,
    });
    persistRuntimeCms();

    const workspace = buildWorkspaceSnapshot(input.propertyId)!;
    if (input.idempotencyKey) {
      processedWorkspaceMutations.set(input.idempotencyKey, workspace);
    }
    return buildSuccess(workspace);
  }

  async discardDraftChanges(
    input: DiscardCmsDraftInput,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>> {
    hydrateRuntimeStore();
    const record = runtimeCmsProperties.find((c) => c.propertyId === input.propertyId);
    if (!record) return buildError(404, "Property CMS record not found.");

    const scope = input.scope ?? "ALL";
    const now = new Date().toISOString();

    const homepageRecord = getCmsHomepageForOrg(record.orgId);
    if (scope === "HOMEPAGE" || scope === "ALL") {
      homepageRecord.draft = cloneData(homepageRecord.published);
      homepageRecord.seoDraft = cloneData(homepageRecord.seoPublished);
      homepageRecord.hasUnpublishedDraftChanges = false;
      homepageRecord.lastSavedAtIso = now;
    }

    if ((scope === "PROPERTY" || scope === "ALL") && record.published) {
      record.draft = cloneData(record.published);
      record.hasUnpublishedDraftChanges = false;
      record.lastSavedAtIso = now;
    }

    appendCmsAudit({
      propertyId: record.propertyId,
      scope: "PUBLICATION",
      action: "DISCARD_DRAFT",
      summary: `Discarded unpublished ${scope.toLowerCase()} draft changes for ${record.draft.profile.displayName}.`,
    });
    persistRuntimeCms();

    const workspace = buildWorkspaceSnapshot(input.propertyId)!;
    return buildSuccess(workspace);
  }
}
