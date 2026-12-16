import type { CurrencyCode, EntityId, ISODateString } from "@/types/common";
import type {
  AccommodationTypeCode,
  PublicAmenityDto,
  PublicHomepageContentDto,
  PublicOccupancyMode,
  PublicPropertyHouseRulesDto,
  PublicPropertyImageDto,
} from "@/types/entities/public";
import type { PropertySummaryDto } from "@/types/entities";

export type CmsPublicationStatus = "DRAFT" | "PUBLISHED" | "UNPUBLISHED";

export type CmsGalleryAssociationType = "PROPERTY" | "ROOM_CATEGORY" | "ROOM";

export type CmsSectionKey =
  | "overview"
  | "homepage"
  | "property"
  | "room-categories"
  | "gallery"
  | "amenities"
  | "seo"
  | "preview";

export interface CmsGalleryAssetDto {
  id: EntityId;
  propertyId: EntityId;
  src: string;
  alt: string;
  caption: string;
  association: CmsGalleryAssociationType;
  roomCategoryId?: EntityId;
  roomNoLabel?: string;
  isPublicApproved: boolean;
  isCover: boolean;
  sortOrder: number;
  isPublished: boolean;
  width: number;
  height: number;
  updatedAtIso: ISODateString;
}

export interface CmsRoomCategoryPresentationDto {
  id: EntityId;
  slug: string;
  name: string;
  sharingLabel: string;
  coolingLabel: string;
  occupancyMode: PublicOccupancyMode;
  shortDescription: string;
  fullDescription: string;
  furnishingDetails: string;
  bathroomType: string;
  includedAmenityCodes: string[];
  monthlyRent: number;
  securityDeposit: number;
  billingIntervalLabel: string;
  currency: CurrencyCode;
  publicationStatus: CmsPublicationStatus;
  isFeatured: boolean;
  sortOrder: number;
  linkedPhysicalRoomCount: number;
  linkedTotalBeds: number;
}

export interface CmsPublicRuleHighlightDto {
  id: string;
  title: string;
  summary: string;
  isPublished: boolean;
}

export interface CmsPropertyPublicProfileDto {
  propertyId: EntityId;
  propertyCode: string;
  slug: string;
  displayName: string;
  propertyTypeCode: string;
  propertyTypeLabel: string;
  accommodationType: AccommodationTypeCode;
  accommodationTypeLabel: string;
  locality: string;
  city: string;
  publicAddressNote: string;
  contactPhone: string;
  contactEmail: string;
  shortDescription: string;
  fullDescription: string;
  furnishingSummary: string;
  mealServiceDescription: string;
  startingRentNote: string;
  billingIntervalLabel: string;
  occupancyModeLabel: string;
  securityDepositAmount: number;
  includedServices: string[];
  additionalCharges: string[];
  houseRules: PublicPropertyHouseRulesDto;
  customRuleHighlights: CmsPublicRuleHighlightDto[];
  amenityCodes: string[];
  amenityHighlights: Record<string, string>;
  isFeatured: boolean;
  featuredRoomCategoryIds: EntityId[];
}

export interface CmsSeoMetadataDto {
  metaTitle: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  ogImageSrc: string;
  canonicalPath: string;
  noIndex: boolean;
  homepageMetaTitle: string;
  homepageMetaDescription: string;
}

export interface CmsPropertySnapshotDto {
  profile: CmsPropertyPublicProfileDto;
  roomCategories: CmsRoomCategoryPresentationDto[];
  gallery: CmsGalleryAssetDto[];
  seo: CmsSeoMetadataDto;
}

export interface CmsPropertyContentRecordDto {
  orgId: EntityId;
  propertyId: EntityId;
  propertyCode: string;
  slug: string;
  publicationStatus: CmsPublicationStatus;
  hasUnpublishedDraftChanges: boolean;
  draft: CmsPropertySnapshotDto;
  published: CmsPropertySnapshotDto | null;
  lastSavedAtIso: ISODateString;
  lastPublishedAtIso?: ISODateString;
  updatedBy: string;
}

export interface CmsHomepageContentRecordDto {
  orgId: EntityId;
  publicationStatus: CmsPublicationStatus;
  hasUnpublishedDraftChanges: boolean;
  draft: PublicHomepageContentDto;
  published: PublicHomepageContentDto;
  seoDraft: {
    metaTitle: string;
    metaDescription: string;
    ogImageSrc: string;
  };
  seoPublished: {
    metaTitle: string;
    metaDescription: string;
    ogImageSrc: string;
  };
  lastSavedAtIso: ISODateString;
  lastPublishedAtIso?: ISODateString;
  updatedBy: string;
}

export interface CmsAuditEntryDto {
  id: string;
  orgId: EntityId;
  propertyId?: EntityId;
  scope: "HOMEPAGE" | "PROPERTY" | "ROOM_CATEGORY" | "GALLERY" | "SEO" | "PUBLICATION";
  action: "SAVE_DRAFT" | "PUBLISH" | "UNPUBLISH" | "DISCARD_DRAFT" | "GALLERY_UPDATE";
  summary: string;
  timestampIso: ISODateString;
  actorLabel: string;
  isDemoMock?: boolean;
}

export interface CmsReadinessItemDto {
  id: string;
  label: string;
  passed: boolean;
  sectionTarget: Exclude<CmsSectionKey, "overview" | "preview">;
}

export interface OwnerCmsWorkspaceDto {
  property: PropertySummaryDto;
  homepage: CmsHomepageContentRecordDto;
  propertyCms: CmsPropertyContentRecordDto;
  availableAmenities: PublicAmenityDto[];
  approvedLibraryAssets: PublicPropertyImageDto[];
  operationalMealServiceEnabled: boolean;
  readinessChecks: CmsReadinessItemDto[];
  auditHistory: CmsAuditEntryDto[];
}

export interface SaveCmsHomepageDraftInput {
  propertyId?: EntityId;
  homepage: PublicHomepageContentDto;
  seoMetaTitle?: string;
  seoMetaDescription?: string;
  seoOgImageSrc?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface SaveCmsPropertyProfileDraftInput {
  propertyId: EntityId;
  displayName: string;
  propertyTypeLabel: string;
  accommodationType: AccommodationTypeCode;
  locality: string;
  city: string;
  publicAddressNote: string;
  contactPhone: string;
  contactEmail?: string;
  shortDescription: string;
  fullDescription: string;
  furnishingSummary: string;
  mealServiceDescription: string;
  startingRentNote: string;
  includedServices: string[];
  additionalCharges: string[];
  houseRules: PublicPropertyHouseRulesDto;
  isFeatured: boolean;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface SaveCmsRoomCategoryDraftInput {
  propertyId: EntityId;
  roomCategoryId: EntityId;
  name: string;
  shortDescription: string;
  fullDescription: string;
  furnishingDetails: string;
  bathroomType: string;
  includedAmenityCodes: string[];
  monthlyRent: number;
  securityDeposit: number;
  publicationStatus: CmsPublicationStatus;
  isFeatured: boolean;
  sortOrder: number;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface SaveCmsGalleryAssetInput {
  propertyId: EntityId;
  assetId?: EntityId;
  src: string;
  alt: string;
  caption: string;
  association: CmsGalleryAssociationType;
  roomCategoryId?: EntityId;
  roomNoLabel?: string;
  isPublicApproved: boolean;
  isCover: boolean;
  isPublished: boolean;
  sortOrder?: number;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface ReorderCmsGalleryInput {
  propertyId: EntityId;
  orderedAssetIds: EntityId[];
  idempotencyKey?: string;
}

export interface SetCmsGalleryCoverInput {
  propertyId: EntityId;
  assetId: EntityId;
  idempotencyKey?: string;
}

export interface RemoveCmsGalleryAssetInput {
  propertyId: EntityId;
  assetId: EntityId;
  idempotencyKey?: string;
}

export interface SaveCmsAmenitiesDraftInput {
  propertyId: EntityId;
  amenityCodes: string[];
  amenityHighlights: Record<string, string>;
  featuredRoomCategoryIds: EntityId[];
  customRuleHighlights: CmsPublicRuleHighlightDto[];
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface SaveCmsSeoDraftInput {
  propertyId: EntityId;
  metaTitle: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  ogImageSrc: string;
  noIndex: boolean;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface PublishCmsContentInput {
  propertyId: EntityId;
  scope?: "PROPERTY" | "HOMEPAGE" | "ALL";
  reason?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface UnpublishCmsPropertyInput {
  propertyId: EntityId;
  reason?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface DiscardCmsDraftInput {
  propertyId: EntityId;
  scope?: "ALL" | "HOMEPAGE" | "PROPERTY";
  idempotencyKey?: string;
}
