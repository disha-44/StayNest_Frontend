export {
  APPROVED_PUBLIC_IMAGE_ASSETS,
  cmsGalleryAssetSchema,
  cmsHomepageFormSchema,
  cmsPropertyProfileSchema,
  cmsRoomCategoryFormSchema,
  cmsSeoFormSchema,
  isApprovedPublicHref,
  isApprovedPublicMediaUrl,
  type CmsGalleryAssetFormValues,
  type CmsHomepageFormValues,
  type CmsPropertyProfileFormValues,
  type CmsRoomCategoryFormValues,
  type CmsSeoFormValues,
} from "@/lib/validations/cms";
export { cmsService } from "@/mock/services/portal-services";
export type {
  AccommodationTypeCode,
  CmsAuditEntryDto,
  CmsGalleryAssetDto,
  CmsGalleryAssociationType,
  CmsHomepageContentRecordDto,
  CmsPropertyContentRecordDto,
  CmsPropertyPublicProfileDto,
  CmsPropertySnapshotDto,
  CmsPublicationStatus,
  CmsPublicRuleHighlightDto,
  CmsReadinessItemDto,
  CmsRoomCategoryPresentationDto,
  CmsSectionKey,
  CmsSeoMetadataDto,
  DiscardCmsDraftInput,
  OwnerCmsWorkspaceDto,
  PublicAmenityDto,
  PublicHomepageContentDto,
  PublicPropertyImageDto,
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

export interface PublicHeroContentDto {
  headline: string;
  description: string;
  locationLabel: string;
}

export const CMS_MODULE = {
  key: "cms",
  label: "Website CMS & Media",
  permissions: ["cms.publish"] as const,
  sections: [
    "overview",
    "homepage",
    "property",
    "room-categories",
    "gallery",
    "amenities",
    "seo",
    "preview",
  ] as const,
} as const;
