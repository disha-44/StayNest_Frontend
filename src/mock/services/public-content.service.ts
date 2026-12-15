import {
  MockPublicContentRepository,
  type IPublicContentRepository,
} from "@/mock/repositories/public-content.repository";
import type { ApiResponse } from "@/types/api";
import type {
  PublicAboutContentDto,
  PublicAmenityDto,
  PublicContactPageDto,
  PublicContactReceiptDto,
  PublicContactSubmissionDto,
  PublicFaqPageDto,
  PublicHomepageContentDto,
  PublicHouseRulesPageDto,
  PublicListPropertyPageDto,
  PublicMealMenuPageDto,
  PublicOwnerLeadReceiptDto,
  PublicOwnerLeadSubmissionDto,
  PublicPolicyPageDto,
  PublicPolicySlug,
} from "@/types/entities";

const publicContentRepo: IPublicContentRepository = new MockPublicContentRepository();

export const publicContentService = {
  getHomepageContent(): Promise<ApiResponse<PublicHomepageContentDto>> {
    return publicContentRepo.getHomepageContent();
  },
  listPublicAmenities(): Promise<ApiResponse<PublicAmenityDto[]>> {
    return publicContentRepo.listPublicAmenities();
  },
  getAboutContent(): Promise<ApiResponse<PublicAboutContentDto>> {
    return publicContentRepo.getAboutContent();
  },
  getContactPageContent(): Promise<ApiResponse<PublicContactPageDto>> {
    return publicContentRepo.getContactPageContent();
  },
  submitContactMessage(
    payload: PublicContactSubmissionDto,
  ): Promise<ApiResponse<PublicContactReceiptDto>> {
    return publicContentRepo.submitContactMessage(payload);
  },
  getFaqContent(): Promise<ApiResponse<PublicFaqPageDto>> {
    return publicContentRepo.getFaqContent();
  },
  getHouseRulesContent(): Promise<ApiResponse<PublicHouseRulesPageDto>> {
    return publicContentRepo.getHouseRulesContent();
  },
  getMealMenuContent(): Promise<ApiResponse<PublicMealMenuPageDto>> {
    return publicContentRepo.getMealMenuContent();
  },
  getListPropertyPageContent(): Promise<ApiResponse<PublicListPropertyPageDto>> {
    return publicContentRepo.getListPropertyPageContent();
  },
  submitOwnerLead(
    payload: PublicOwnerLeadSubmissionDto,
  ): Promise<ApiResponse<PublicOwnerLeadReceiptDto>> {
    return publicContentRepo.submitOwnerLead(payload);
  },
  getPolicyBySlug(slug: PublicPolicySlug): Promise<ApiResponse<PublicPolicyPageDto>> {
    return publicContentRepo.getPolicyBySlug(slug);
  },
};
