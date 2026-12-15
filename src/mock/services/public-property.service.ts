import {
  MockPublicPropertyRepository,
  type IPublicPropertyRepository,
} from "@/mock/repositories/public-property.repository";
import type { ApiResponse } from "@/types/api";
import type {
  PublicFeaturedPropertyDto,
  PublicInquiryReceiptDto,
  PublicInquirySubmissionDto,
  PublicPropertyDetailDto,
  PublicPropertyRatingSummaryDto,
  PublicPropertyReviewDto,
  PublicPropertySearchParams,
  PublicReviewEligibilityDto,
  PublicReviewQueryParams,
  PublicRoomCategoryDetailDto,
  PublicRoomCategoryRequestContext,
  PublicSearchFilterOptionsDto,
} from "@/types/entities";

const publicPropertyRepo: IPublicPropertyRepository = new MockPublicPropertyRepository();

export const publicPropertyService = {
  listFeaturedProperties(): Promise<ApiResponse<PublicFeaturedPropertyDto[]>> {
    return publicPropertyRepo.listFeaturedProperties();
  },
  searchProperties(
    params?: PublicPropertySearchParams,
  ): Promise<ApiResponse<PublicFeaturedPropertyDto[]>> {
    return publicPropertyRepo.searchProperties(params);
  },
  getPropertyBySlug(slug: string): Promise<ApiResponse<PublicPropertyDetailDto>> {
    return publicPropertyRepo.getPropertyBySlug(slug);
  },
  getRoomCategoryBySlug(
    propertySlug: string,
    roomCategorySlug: string,
    context?: PublicRoomCategoryRequestContext,
  ): Promise<ApiResponse<PublicRoomCategoryDetailDto>> {
    return publicPropertyRepo.getRoomCategoryBySlug(propertySlug, roomCategorySlug, context);
  },
  getSearchFilterOptions(): Promise<ApiResponse<PublicSearchFilterOptionsDto>> {
    return publicPropertyRepo.getSearchFilterOptions();
  },
  submitInquiry(
    payload: PublicInquirySubmissionDto,
  ): Promise<ApiResponse<PublicInquiryReceiptDto>> {
    return publicPropertyRepo.submitInquiry(payload);
  },
  getPropertyRatingSummary(
    propertyId: string,
  ): Promise<ApiResponse<PublicPropertyRatingSummaryDto>> {
    return publicPropertyRepo.getPropertyRatingSummary(propertyId);
  },
  listPropertyReviews(
    params: PublicReviewQueryParams,
  ): Promise<ApiResponse<PublicPropertyReviewDto[]>> {
    return publicPropertyRepo.listPropertyReviews(params);
  },
  getReviewEligibility(
    propertySlug: string,
  ): Promise<ApiResponse<PublicReviewEligibilityDto>> {
    return publicPropertyRepo.getReviewEligibility(propertySlug);
  },
};
