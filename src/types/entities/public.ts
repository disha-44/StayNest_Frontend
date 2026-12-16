import type {
  CurrencyCode,
  EntityId,
  ISODateString,
  SelectOption,
} from "@/types/common";
import type { DynamicMasterOptionDto } from "@/types/entities";

export type PublicAmenityIconKey =
  | "wifi"
  | "shirt"
  | "sparkles"
  | "utensils"
  | "car"
  | "sofa"
  | "zap"
  | "shield";

export interface PublicAmenityDto {
  id: EntityId;
  code: string;
  label: string;
  description: string;
  iconKey: PublicAmenityIconKey;
  category: string;
  sortOrder: number;
  isActive: boolean;
}

export interface PublicPropertyImageDto {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export type AccommodationTypeCode = "LADIES" | "GENTS" | "CO_LIVING";

export interface PublicFeaturedPropertyDto {
  id: EntityId;
  orgId?: EntityId;
  slug: string;
  name: string;
  propertyTypeCode: string;
  propertyTypeLabel: string;
  accommodationType: AccommodationTypeCode;
  accommodationTypeLabel: string;
  locality: string;
  city: string;
  shortSummary: string;
  coverImage: PublicPropertyImageDto;
  sharingOptions: { code: string; label: string }[];
  coolingOptions: { code: string; label: string }[];
  startingMonthlyRent: number;
  currency: CurrencyCode;
  amenityCodes: string[];
  isFeatured: boolean;
  isDemoMock: true;
}

export type PublicOccupancyMode = "PER_BED" | "EXCLUSIVE_ROOM";

export interface PublicPropertyRoomCategoryDto {
  id: EntityId;
  slug: string;
  name: string;
  sharingLabel: string;
  coolingLabel: string;
  occupancyMode: PublicOccupancyMode;
  shortDescription?: string;
  furnishingDetails?: string;
  bathroomType?: string;
  includedAmenityCodes: string[];
  monthlyRent: number;
  billingIntervalLabel: string;
  securityDeposit?: number;
  coverImage?: PublicRoomCategoryImageDto;
}

export type PublicRoomImageSourceTier =
  | "APPROVED_PHYSICAL_ROOM"
  | "ROOM_CATEGORY"
  | "PROPERTY_FALLBACK";

export interface PublicRoomCategoryImageDto extends PublicPropertyImageDto {
  sourceTier: PublicRoomImageSourceTier;
  isPublicApproved: boolean;
  caption?: string;
}

export type PublicAvailabilityStatusCode =
  | "REQUIRES_INQUIRY_CONFIRMATION"
  | "AVAILABLE"
  | "LIMITED"
  | "WAITLIST"
  | "UNAVAILABLE";

export interface PublicRoomAvailabilityPresentationDto {
  statusCode: PublicAvailabilityStatusCode;
  statusLabel: string;
  requiresConfirmation: boolean;
  requestedMoveInDate?: string;
  confirmationNote: string;
  workflowStages: {
    requestedMoveInDateNote: string;
    availabilityStatusNote: string;
    reservationHoldNote: string;
    confirmedBookingNote: string;
    residentAllocationNote: string;
  };
}

export interface PublicRoomCategoryDetailDto {
  property: {
    id: EntityId;
    slug: string;
    name: string;
    propertyTypeCode: string;
    propertyTypeLabel: string;
    accommodationType: AccommodationTypeCode;
    accommodationTypeLabel: string;
    locality: string;
    city: string;
    publicAddressNote: string;
    coverImage: PublicPropertyImageDto;
    isDemoMock: true;
  };
  roomCategory: PublicPropertyRoomCategoryDto & {
    description: string;
    includedServices: string[];
    additionalCharges: string[];
    gallery: PublicRoomCategoryImageDto[];
    availability: PublicRoomAvailabilityPresentationDto;
  };
  otherRoomCategories: PublicPropertyRoomCategoryDto[];
  allPropertyRoomCategories: PublicPropertyRoomCategoryDto[];
}

export interface PublicRoomCategoryRequestContext {
  moveInDate?: string;
}

export type PublicInquiryActionMode =
  | "GENERAL_INQUIRY"
  | "AVAILABILITY_INQUIRY"
  | "VISIT_REQUEST";

export interface PublicInquirySubmissionDto {
  mode: PublicInquiryActionMode;
  propertyId?: EntityId;
  propertySlug?: string;
  propertyName: string;
  roomCategoryId: string;
  roomCategoryName: string;
  fullName: string;
  phone: string;
  preferredDate?: string;
  notes?: string;
  idempotencyKey?: string;
}

export interface PublicInquiryReceiptDto {
  inquiryReferenceId: string;
  mode: PublicInquiryActionMode;
  inquiryTypeLabel: string;
  confirmationHeading: string;
  propertyName: string;
  roomCategoryName: string;
  preferredDate?: string;
  statusLabel: string;
  nextStepMessage: string;
  receivedAtIso: string;
  isDemoMock: true;
}

export interface PublicPropertyPricingDto {
  startingRent: number;
  billingIntervalLabel: string;
  occupancyModeLabel: string;
  securityDeposit?: number;
  additionalCharges?: string[];
  includedServices?: string[];
}

export interface PublicPropertyHouseRulesDto {
  visitorPolicy?: string;
  entryTiming?: string;
  foodPolicy?: string;
  smokingPolicy?: string;
  cancellationPolicy?: string;
}

export interface PublicPropertyDetailDto extends PublicFeaturedPropertyDto {
  fullDescription: string;
  publicAddressNote: string;
  furnishingSummary?: string;
  gallery: PublicPropertyImageDto[];
  roomCategories: PublicPropertyRoomCategoryDto[];
  pricingBreakdown: PublicPropertyPricingDto;
  houseRules: PublicPropertyHouseRulesDto;
  seo?: {
    metaTitle: string;
    metaDescription: string;
    ogTitle: string;
    ogDescription: string;
    ogImageSrc?: string;
    noIndex: boolean;
  };
}

export interface PublicBenefitDto {
  id: EntityId;
  title: string;
  description: string;
  iconKey: "search" | "wallet" | "sparkles" | "clipboard" | "building";
}

export interface PublicHowItWorksStepDto {
  stepNumber: number;
  title: string;
  description: string;
  iconKey: "compass" | "bed" | "send";
}

export interface PublicHomepageContentDto {
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
    heroImage: PublicPropertyImageDto;
  };
  benefits: {
    eyebrow: string;
    heading: string;
    subheading: string;
    items: PublicBenefitDto[];
  };
  howItWorks: {
    eyebrow: string;
    heading: string;
    subheading: string;
    steps: PublicHowItWorksStepDto[];
  };
  cta: {
    eyebrow: string;
    headline: string;
    description: string;
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
  };
  demoContact: {
    label: string;
    email: string;
    phone: string;
    address: string;
  };
  seo?: {
    metaTitle: string;
    metaDescription: string;
    ogImageSrc?: string;
  };
}

export interface PublicSearchFilterOptionsDto {
  locations: SelectOption[];
  budgets: SelectOption[];
  accommodationTypes: DynamicMasterOptionDto[];
  sharingTypes: DynamicMasterOptionDto[];
  coolingTypes: DynamicMasterOptionDto[];
  amenities: PublicAmenityDto[];
}

export type PublicPropertySortOption = "recommended" | "rent_asc" | "rent_desc";

export interface PublicPropertySearchParams {
  location?: string;
  maxBudget?: number;
  accommodationType?: string;
  sharing?: string;
  cooling?: string;
  amenities?: string[];
  moveInDate?: string;
  sort?: PublicPropertySortOption;
  page?: number;
  pageSize?: number;
}

export interface PublicAboutContentDto {
  eyebrow: string;
  title: string;
  subtitle: string;
  demoNotice: string;
  whatIsStayNest: {
    eyebrow: string;
    heading: string;
    paragraphs: string[];
    pillars: {
      id: string;
      title: string;
      description: string;
      iconKey: "compass" | "layers" | "shield";
    }[];
  };
  benefits: PublicHomepageContentDto["benefits"];
  howItWorks: PublicHomepageContentDto["howItWorks"];
  cta: PublicHomepageContentDto["cta"];
}

export interface PublicContactPageDto {
  eyebrow: string;
  title: string;
  subtitle: string;
  demoNotice: string;
  demoContact: PublicHomepageContentDto["demoContact"];
  subjectSuggestions: string[];
  responseNote: string;
}

export interface PublicContactSubmissionDto {
  fullName: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  idempotencyKey?: string;
}

export interface PublicContactReceiptDto {
  contactReferenceId: string;
  confirmationHeading: string;
  fullName: string;
  phone: string;
  email?: string;
  subject: string;
  statusLabel: string;
  nextStepMessage: string;
  receivedAtIso: string;
  isDemoMock: true;
}

export interface PublicFaqItemDto {
  id: string;
  question: string;
  answer: string;
}

export interface PublicFaqCategoryDto {
  id: string;
  label: string;
  description: string;
  items: PublicFaqItemDto[];
}

export interface PublicFaqPageDto {
  eyebrow: string;
  title: string;
  subtitle: string;
  demoNotice: string;
  categories: PublicFaqCategoryDto[];
}

export interface PublicRuleSectionDto {
  id: string;
  title: string;
  summary: string;
  configurableNote: string;
  items: string[];
  iconKey:
    | "shield"
    | "users"
    | "moon"
    | "sparkles"
    | "wifi"
    | "utensils"
    | "lock"
    | "wallet";
}

export interface PublicHouseRulesPageDto {
  eyebrow: string;
  title: string;
  subtitle: string;
  demoNotice: string;
  sections: PublicRuleSectionDto[];
  propertyVariationExamples: {
    propertySlug: string;
    propertyName: string;
    accommodationTypeLabel: string;
    highlight: string;
  }[];
}

export type PublicMealSlotType = "BREAKFAST" | "LUNCH" | "EVENING_SNACKS" | "DINNER";

export type PublicMealDietType = "VEG" | "NON_VEG" | "VEG_AND_NON_VEG";

export interface PublicMealEntryDto {
  slot: PublicMealSlotType;
  slotLabel: string;
  timingLabel: string;
  itemsSummary: string;
  dietType: PublicMealDietType;
  dietLabel: string;
}

export interface PublicMealDayScheduleDto {
  dayCode: "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN";
  dayLabel: string;
  meals: PublicMealEntryDto[];
}

export interface PublicMealMenuPageDto {
  eyebrow: string;
  title: string;
  subtitle: string;
  demoNotice: string;
  mealServiceNote: string;
  propertiesWithMeals: {
    propertySlug: string;
    propertyName: string;
    locality: string;
    mealPolicyNote: string;
  }[];
  propertiesWithoutIncludedMeals: {
    propertySlug: string;
    propertyName: string;
    locality: string;
    note: string;
  }[];
  weeklySchedule: PublicMealDayScheduleDto[];
}

export interface PublicReviewCategoryRatingsDto {
  cleanliness?: number;
  facilities?: number;
  location?: number;
  valueForMoney?: number;
}

export type PublicReviewModerationStatus =
  | "PENDING_REVIEW"
  | "PUBLISHED"
  | "REJECTED";

export interface PublicPropertyReviewDto {
  id: EntityId;
  propertyId: EntityId;
  reviewerDisplayName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  title?: string;
  comment: string;
  reviewDate: ISODateString;
  isVerifiedStay: boolean;
  categoryRatings?: PublicReviewCategoryRatingsDto;
  moderationStatus: PublicReviewModerationStatus;
  isDemoMock: true;
}

export interface PublicRatingBreakdownItemDto {
  stars: 5 | 4 | 3 | 2 | 1;
  count: number;
  percentage: number;
}

export interface PublicPropertyRatingSummaryDto {
  propertyId: EntityId;
  averageRating: number | null;
  totalReviews: number;
  breakdown: PublicRatingBreakdownItemDto[];
  highlights: string[];
  isDemoMock: true;
}

export type PublicReviewSortOption = "recent" | "highest" | "lowest";

export interface PublicReviewQueryParams {
  propertyId: EntityId;
  rating?: 1 | 2 | 3 | 4 | 5;
  sort?: PublicReviewSortOption;
  page?: number;
  pageSize?: number;
}

export type PublicReviewEligibilityStatus =
  | "UNAUTHENTICATED"
  | "ELIGIBLE"
  | "INELIGIBLE_NO_COMPLETED_STAY"
  | "ALREADY_REVIEWED";

export interface PublicReviewEligibilityDto {
  status: PublicReviewEligibilityStatus;
  canSubmit: boolean;
  isDemoPlaceholder: true;
  message: string;
  loginHref: string;
  expectedModerationStatus: "PENDING_REVIEW";
}

export type OwnerLeadPropertyType = "PG" | "HOSTEL" | "CO_LIVING" | "OTHER";

export type OwnerLeadAccommodationType = "LADIES" | "GENTS" | "CO_LIVING" | "OTHER";

export interface PublicOwnerBenefitItemDto {
  id: string;
  title: string;
  description: string;
  iconKey: "search" | "layers" | "inbox" | "sparkles" | "building";
}

export interface PublicOwnerProcessStepDto {
  stepNumber: number;
  title: string;
  description: string;
}

export interface PublicListPropertyPageDto {
  eyebrow: string;
  demoNotice: string;
  hero: {
    heading: string;
    description: string;
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
  };
  benefits: {
    eyebrow: string;
    heading: string;
    subheading: string;
    items: PublicOwnerBenefitItemDto[];
  };
  howItWorks: {
    eyebrow: string;
    heading: string;
    subheading: string;
    steps: PublicOwnerProcessStepDto[];
  };
  propertyTypeOptions: { value: OwnerLeadPropertyType; label: string }[];
  accommodationTypeOptions: { value: OwnerLeadAccommodationType; label: string }[];
  privacyNote: string;
}

export interface PublicOwnerLeadSubmissionDto {
  fullName: string;
  phone: string;
  email?: string;
  propertyName: string;
  city: string;
  locality: string;
  propertyType: OwnerLeadPropertyType;
  accommodationType: OwnerLeadAccommodationType;
  approximateRooms?: number;
  notes?: string;
  idempotencyKey?: string;
}

export interface PublicOwnerLeadReceiptDto {
  leadReferenceId: string;
  confirmationHeading: string;
  fullName: string;
  phone: string;
  email?: string;
  propertyName: string;
  city: string;
  locality: string;
  propertyTypeLabel: string;
  accommodationTypeLabel: string;
  approximateRooms?: number;
  statusLabel: string;
  nextStepMessage: string;
  demoDisclosureNote: string;
  receivedAtIso: string;
  isDemoMock: true;
}

export type PublicPolicySlug = "terms" | "privacy" | "cancellation-policy";

export interface PublicPolicySectionDto {
  id: string;
  heading: string;
  summary?: string;
  paragraphs: string[];
  bullets?: string[];
  note?: string;
}

export interface PublicPolicyCrossLinkDto {
  label: string;
  href: string;
  description: string;
}

export interface PublicPolicyPageDto {
  slug: PublicPolicySlug;
  eyebrow: string;
  breadcrumbLabel: string;
  title: string;
  subtitle: string;
  draftStatusBadge: string;
  lastUpdatedLabel: string;
  demoNotice: string;
  sections: PublicPolicySectionDto[];
  crossLinks: PublicPolicyCrossLinkDto[];
  contactPrompt: {
    heading: string;
    description: string;
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
  };
}
