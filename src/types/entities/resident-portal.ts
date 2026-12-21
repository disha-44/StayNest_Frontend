import type { CurrencyCode, EntityId, ISODateString } from "@/types/common";
import type {
  BookingPaymentStatus,
  DynamicMasterOptionDto,
  MealAttendanceStatus,
  MealDayCode,
  MealDietType,
  MealSlotCode,
  MealSubscriptionStatus,
  OwnerMealPlanBillingInterval,
  OwnerResidentOrigin,
  OwnerResidentStatus,
  PublicAmenityDto,
  PublicPropertyHouseRulesDto,
  ServiceRequestActivityType,
  ServiceRequestPriority,
  ServiceRequestStatus,
} from "@/types/entities";

export interface ResidentDemoAccountDto {
  userId: EntityId;
  orgId: EntityId;
  residentId: EntityId;
  residentReference: string;
  displayName: string;
  email: string;
  propertyId: EntityId;
  propertyName: string;
  roomSummary: string;
  residentStatus: OwnerResidentStatus;
  avatarInitials: string;
}

export type ResidentRequestReviewStatus =
  | "PENDING_OWNER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "WITHDRAWN"
  | "CANCELLED_BY_RESIDENT"
  | "PROCESSED";

export type OwnerRequestReviewFilterStatus =
  | "ALL"
  | "PENDING_OWNER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "WITHDRAWN";

export type OwnerRequestDecision = "APPROVED" | "REJECTED";

export type OwnerCheckoutStatus =
  | "AWAITING_CHECKOUT"
  | "CHECKOUT_IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type OwnerCheckoutFilterStatus = "ALL" | OwnerCheckoutStatus;

export type CheckoutRoomCondition = "GOOD" | "MINOR_WEAR" | "NEEDS_MAINTENANCE";

export type CheckoutSettlementStatus =
  | "SETTLED"
  | "BALANCE_DUE"
  | "REFUNDABLE_DEPOSIT"
  | "MANUAL_REVIEW_REQUIRED";

export interface OwnerCheckoutChecklistStateDto {
  identityAndBelongingsVerified: boolean;
  roomAndBedInspected: boolean;
  keysAccessReturned: boolean;
  roomConditionRecorded: boolean;
  roomConditionGrade?: CheckoutRoomCondition;
  outstandingDuesReviewed: boolean;
  depositSettlementReviewed: boolean;
  finalCheckoutConfirmed: boolean;
}

export interface OwnerMoveOutCheckoutMetadataDto {
  checkoutStatus: OwnerCheckoutStatus;
  checklist: OwnerCheckoutChecklistStateDto;
  inspectionNote?: string;
  actualCheckoutDate?: ISODateString;
  initiatedAtIso?: ISODateString;
  completedAtIso?: ISODateString;
  completedBy?: string;
  cancelledAtIso?: ISODateString;
  cancelledBy?: string;
  cancellationReason?: string;
}

export interface OwnerCheckoutFinancialSummaryDto {
  hasLinkedBooking: boolean;
  linkedBookingReference?: string;
  totalPayable?: number;
  recordedPaymentsTotal: number;
  recordedRefundsTotal: number;
  outstandingRentDue: number;
  securityDeposit?: number;
  potentialRefundableBalance?: number;
  settlementStatus: CheckoutSettlementStatus;
  settlementStatusLabel: string;
  incompleteDataReasons: string[];
  requiresManualReview: boolean;
  separationDisclaimer: string;
}

export interface OwnerCheckoutSummaryItemDto {
  requestId: EntityId;
  requestReference: string;
  orgId: EntityId;
  residentId: EntityId;
  residentReference: string;
  residentName: string;
  propertyId: EntityId;
  propertyName: string;
  origin: OwnerResidentOrigin;
  assignedRoomId?: EntityId;
  assignedRoomNo?: string;
  assignedBedId?: EntityId;
  assignedBedLabel?: string;
  occupancyMode: "PER_BED" | "EXCLUSIVE_ROOM";
  moveInDate: ISODateString;
  approvedMoveOutDate: ISODateString;
  actualCheckoutDate?: ISODateString;
  currentResidentStatus: OwnerResidentStatus;
  moveOutRequestStatus: ResidentRequestReviewStatus;
  checkoutStatus: OwnerCheckoutStatus;
  checklist: OwnerCheckoutChecklistStateDto;
  checklistCompletedCount: number;
  checklistTotalCount: number;
  inspectionNote?: string;
  cancellationReason?: string;
  completedAtIso?: ISODateString;
  completedBy?: string;
  cancelledAtIso?: ISODateString;
  financialSummary: OwnerCheckoutFinancialSummaryDto;
  isEligibleForCheckout: boolean;
  eligibilityBlockers: string[];
  bedCurrentState?: "AVAILABLE" | "HELD" | "OCCUPIED" | "BLOCKED" | "MISSING";
  isDemoMock: true;
}

export interface OwnerCheckoutListResultDto {
  items: OwnerCheckoutSummaryItemDto[];
  awaitingCount: number;
  inProgressCount: number;
  completedCount: number;
  cancelledCount: number;
}

export interface OwnerCheckoutEligibilityDto {
  eligible: boolean;
  residentId: EntityId;
  residentReference: string;
  residentStatus: OwnerResidentStatus;
  requestId?: EntityId;
  requestReference?: string;
  requestStatus?: ResidentRequestReviewStatus;
  approvedMoveOutDate?: ISODateString;
  roomAllocationValid: boolean;
  blockers: string[];
}

export interface SaveOwnerCheckoutProgressInput {
  propertyId: EntityId;
  requestId: EntityId;
  checklist: OwnerCheckoutChecklistStateDto;
  actualCheckoutDate?: ISODateString;
  inspectionNote?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface CompleteOwnerCheckoutInput {
  propertyId: EntityId;
  requestId: EntityId;
  checklist: OwnerCheckoutChecklistStateDto;
  actualCheckoutDate?: ISODateString;
  inspectionNote?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface CancelOwnerCheckoutInput {
  propertyId: EntityId;
  requestId: EntityId;
  cancellationReason?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface ResidentMoveOutRequestDto {
  id: EntityId;
  requestReference: string;
  orgId: EntityId;
  residentId: EntityId;
  residentReference: string;
  propertyId: EntityId;
  expectedMoveOutDate: ISODateString;
  reason: string;
  status: ResidentRequestReviewStatus;
  createdAtIso: ISODateString;
  reviewedAtIso?: ISODateString;
  checkoutStatus?: OwnerCheckoutStatus;
  actualCheckoutDate?: ISODateString;
  checkoutCompletedAtIso?: ISODateString;
  /**
   * Owner-only review & internal inspection metadata (stripped by MockResidentPortalRepository before resident serialization).
   */
  reviewedBy?: string;
  ownerDecisionNote?: string;
  checkoutMetadata?: OwnerMoveOutCheckoutMetadataDto;
  isDemoMock: true;
}

export type OnboardingDocumentType =
  | "GOVT_ID"
  | "PHOTOGRAPH"
  | "ADDRESS_PROOF"
  | "OTHER";

export type OnboardingDocumentReviewStatus =
  | "NOT_SUBMITTED"
  | "SUBMITTED"
  | "VERIFIED"
  | "REJECTED";

export type OwnerOnboardingStatus =
  | "AWAITING_ONBOARDING"
  | "DOCUMENTS_PENDING"
  | "PAYMENT_REVIEW"
  | "READY_FOR_CHECKIN"
  | "CHECKED_IN"
  | "BLOCKED";

export type OwnerOnboardingFilterStatus = "ALL" | OwnerOnboardingStatus;

export interface OwnerOnboardingDocumentDto {
  type: OnboardingDocumentType;
  label: string;
  isMandatory: boolean;
  status: OnboardingDocumentReviewStatus;
  reviewNote?: string;
  updatedAtIso?: ISODateString;
  updatedBy?: string;
}

export interface OwnerCheckInChecklistStateDto {
  residentIdentityVerified: boolean;
  requiredDocumentsReviewed: boolean;
  bookingAndDateVerified: boolean;
  roomBedAllocationConfirmed: boolean;
  paymentDepositReviewed: boolean;
  keysAccessHandedOver: boolean;
  finalCheckInConfirmed: boolean;
}

export interface OwnerOnboardingRecordDto {
  id: EntityId;
  onboardingReference: string;
  orgId: EntityId;
  bookingId: EntityId;
  propertyId: EntityId;
  residentId?: EntityId;
  bookingVerified: boolean;
  residentInfoVerified: boolean;
  residentInfoVerifiedAtIso?: ISODateString;
  roomAllocationVerified: boolean;
  roomAllocationReviewedAtIso?: ISODateString;
  paymentReviewed: boolean;
  paymentReviewedAtIso?: ISODateString;
  documents: OwnerOnboardingDocumentDto[];
  checklist: OwnerCheckInChecklistStateDto;
  actualCheckInDate?: ISODateString;
  internalOwnerNote?: string;
  checkInCompletedAtIso?: ISODateString;
  checkInCompletedBy?: string;
}

export interface OwnerOnboardingPaymentSummaryDto {
  totalPayable: number;
  monthlyRent: number;
  securityDeposit: number;
  additionalCharges: number;
  recordedPaymentsTotal: number;
  recordedRefundsTotal: number;
  outstandingAmount: number;
  paymentStatus: BookingPaymentStatus;
  requiresManualReview: boolean;
  financialWarnings: string[];
  separationDisclaimer: string;
}

export interface OwnerOnboardingStageSummaryDto {
  bookingVerified: boolean;
  residentInfoVerified: boolean;
  documentsReviewed: boolean;
  roomAllocationVerified: boolean;
  paymentReviewed: boolean;
  checklistCompleted: boolean;
  finalCheckedIn: boolean;
  completedStagesCount: number;
  totalStagesCount: number;
}

export interface OwnerOnboardingSummaryItemDto {
  onboardingId: EntityId;
  onboardingReference: string;
  orgId: EntityId;
  bookingId: EntityId;
  bookingReference: string;
  propertyId: EntityId;
  propertyName: string;
  residentId?: EntityId;
  residentReference?: string;
  residentName: string;
  residentPhone: string;
  residentEmail?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  residentStatus?: OwnerResidentStatus;
  roomCategoryId: EntityId;
  roomCategoryName: string;
  occupancyMode: "PER_BED" | "EXCLUSIVE_ROOM";
  sharingLabel: string;
  assignedRoomId?: EntityId;
  assignedRoomNo?: string;
  assignedBedId?: EntityId;
  assignedBedLabel?: string;
  bedCurrentState: "AVAILABLE" | "HELD" | "OCCUPIED" | "BLOCKED" | "MISSING";
  plannedCheckInDate: ISODateString;
  expectedMoveOutDate?: ISODateString;
  actualCheckInDate?: ISODateString;
  bookingStatus: import("@/types/entities").OwnerBookingStatus;
  documentSummaryStatus: "VERIFIED" | "REJECTED" | "SUBMITTED" | "NOT_SUBMITTED";
  paymentReviewStatus: "VERIFIED" | "PENDING" | "MANUAL_REVIEW_REQUIRED";
  overallStatus: OwnerOnboardingStatus;
  checkInEligible: boolean;
  eligibilityBlockers: string[];
  outstandingRequirements: string[];
  stages: OwnerOnboardingStageSummaryDto;
  documents: OwnerOnboardingDocumentDto[];
  checklist: OwnerCheckInChecklistStateDto;
  checklistCompletedCount: number;
  checklistTotalCount: number;
  paymentSummary: OwnerOnboardingPaymentSummaryDto;
  roomAllocationValid: boolean;
  roomAllocationIssue?: string;
  internalOwnerNote?: string;
  checkInCompletedAtIso?: ISODateString;
  checkInCompletedBy?: string;
  createdAtIso: ISODateString;
  isDemoMock: true;
}

export interface OwnerOnboardingListResultDto {
  items: OwnerOnboardingSummaryItemDto[];
  awaitingCount: number;
  documentsPendingCount: number;
  paymentReviewCount: number;
  readyForCheckInCount: number;
  checkedInCount: number;
  blockedCount: number;
}

export interface VerifyOnboardingResidentInput {
  propertyId: EntityId;
  bookingId: EntityId;
  fullName?: string;
  phone?: string;
  email?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  permanentAddress?: string;
  simulateFailure?: boolean;
}

export interface UpdateOnboardingDocumentInput {
  propertyId: EntityId;
  bookingId: EntityId;
  documentType: OnboardingDocumentType;
  status: OnboardingDocumentReviewStatus;
  reviewNote?: string;
  simulateFailure?: boolean;
}

export interface VerifyOnboardingAllocationInput {
  propertyId: EntityId;
  bookingId: EntityId;
  simulateFailure?: boolean;
}

export interface VerifyOnboardingPaymentInput {
  propertyId: EntityId;
  bookingId: EntityId;
  reviewed: boolean;
  simulateFailure?: boolean;
}

export interface SaveOnboardingChecklistInput {
  propertyId: EntityId;
  bookingId: EntityId;
  checklist: OwnerCheckInChecklistStateDto;
  actualCheckInDate?: ISODateString;
  internalOwnerNote?: string;
  simulateFailure?: boolean;
}

export interface CompleteOnboardingCheckInInput {
  propertyId: EntityId;
  bookingId: EntityId;
  checklist: OwnerCheckInChecklistStateDto;
  actualCheckInDate?: ISODateString;
  internalOwnerNote?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export type ResidentRenewalStatus =
  | "PENDING_OWNER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "WITHDRAWN"
  | "EXPIRED";

export type OwnerRenewalFilterStatus = "ALL" | ResidentRenewalStatus;

export interface ResidentRenewalRequestDto {
  id: EntityId;
  requestReference: string;
  orgId: EntityId;
  residentId: EntityId;
  residentReference: string;
  propertyId: EntityId;
  bookingId: EntityId;
  bookingReference: string;
  previousEndDate: ISODateString;
  requestedNewEndDate: ISODateString;
  additionalDays: number;
  monthlyRentSnapshot: number;
  estimatedExtensionAmount?: number;
  estimateDisclaimer: string;
  residentNote?: string;
  status: ResidentRenewalStatus;
  rejectionReason?: string;
  createdAtIso: ISODateString;
  reviewedAtIso?: ISODateString;
  /**
   * Owner-only review audit fields (stripped by MockResidentPortalRepository before resident serialization).
   */
  reviewedBy?: string;
  internalOwnerNote?: string;
  isDemoMock: true;
}

export interface OwnerRenewalAvailabilityCheckDto {
  isAvailable: boolean;
  blockers: string[];
  roomBedStatusLabel: string;
  overlappingBookingRef?: string;
}

export interface OwnerRenewalFinancialReviewDto {
  monthlyRent: number;
  additionalDays: number;
  estimatedExtensionAmount?: number;
  totalPayableSnapshot: number;
  securityDeposit: number;
  recordedPaymentsTotal: number;
  outstandingBalance: number;
  requiresManualReview: boolean;
  pricingNote: string;
}

export interface OwnerRenewalRequestViewDto {
  id: EntityId;
  requestReference: string;
  orgId: EntityId;
  residentId: EntityId;
  residentReference: string;
  residentName: string;
  residentStatus: OwnerResidentStatus;
  propertyId: EntityId;
  propertyName: string;
  bookingId: EntityId;
  bookingReference: string;
  bookingStatus: import("@/types/entities").OwnerBookingStatus;
  assignedRoomId?: EntityId;
  assignedRoomNo?: string;
  assignedBedId?: EntityId;
  assignedBedLabel?: string;
  occupancyMode: "PER_BED" | "EXCLUSIVE_ROOM";
  currentCheckInDate: ISODateString;
  actualCheckInDate?: ISODateString;
  previousEndDate: ISODateString;
  currentLiveEndDate?: ISODateString;
  requestedNewEndDate: ISODateString;
  additionalDays: number;
  residentNote?: string;
  status: ResidentRenewalStatus;
  rejectionReason?: string;
  createdAtIso: ISODateString;
  reviewedAtIso?: ISODateString;
  reviewedBy?: string;
  internalOwnerNote?: string;
  availabilityCheck: OwnerRenewalAvailabilityCheckDto;
  moveOutConflict: {
    hasConflict: boolean;
    conflictMessage?: string;
  };
  financialReview: OwnerRenewalFinancialReviewDto;
  isEligibleForApproval: boolean;
  approvalBlockers: string[];
  isDemoMock: true;
}

export interface OwnerRenewalListResultDto {
  items: OwnerRenewalRequestViewDto[];
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  withdrawnCount: number;
  expiredCount: number;
}

export interface SubmitResidentRenewalInput {
  requestedNewEndDate: ISODateString;
  note?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface ReviewOwnerRenewalInput {
  propertyId: EntityId;
  renewalId: EntityId;
  decision: "APPROVED" | "REJECTED";
  rejectionReason?: string;
  internalOwnerNote?: string;
  expectedCurrentEndDate?: ISODateString;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface OwnerResidentMoveOutRequestViewDto {
  id: EntityId;
  requestReference: string;
  orgId: EntityId;
  residentId: EntityId;
  residentReference: string;
  residentName: string;
  propertyId: EntityId;
  propertyName: string;
  assignedRoomNo?: string;
  assignedBedLabel?: string;
  currentResidentStatus: OwnerResidentStatus;
  expectedMoveOutDate: ISODateString;
  reason: string;
  status: ResidentRequestReviewStatus;
  createdAtIso: ISODateString;
  reviewedAtIso?: ISODateString;
  reviewedBy?: string;
  ownerDecisionNote?: string;
  isDemoMock: true;
}

export interface OwnerMoveOutRequestListResultDto {
  items: OwnerResidentMoveOutRequestViewDto[];
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  withdrawnCount: number;
}

export interface ReviewOwnerMoveOutRequestInput {
  propertyId: EntityId;
  requestId: EntityId;
  decision: OwnerRequestDecision;
  decisionNote?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface ResidentPaymentRecordDto {
  id: EntityId;
  paymentReference: string;
  bookingReference?: string;
  paymentDate: ISODateString;
  amount: number;
  currency: CurrencyCode;
  paymentModeLabel: string;
  categoryLabel: string;
  recordedStatus: "RECORDED" | "REFUNDED" | "CANCELLED";
  externalReference?: string;
  receiptStatusLabel: string;
  notes?: string;
}

export interface ResidentServiceRequestActivityDto {
  id: string;
  entryType: ServiceRequestActivityType;
  action: string;
  fromStatus?: ServiceRequestStatus;
  toStatus?: ServiceRequestStatus;
  noteText?: string;
  timestampIso: ISODateString;
  actorLabel: string;
}

export interface ResidentServiceRequestDto {
  id: EntityId;
  requestReference: string;
  propertyId: EntityId;
  propertyName: string;
  title: string;
  description: string;
  categoryCode: string;
  categoryLabel: string;
  priority: ServiceRequestPriority;
  status: ServiceRequestStatus;
  roomNo?: string;
  reportedDate: ISODateString;
  reportedAtIso: ISODateString;
  targetResolutionDate?: ISODateString;
  resolvedAtIso?: ISODateString;
  resolutionNotes?: string;
  createdBy: string;
  updatedAtIso: ISODateString;
  activityLog: ResidentServiceRequestActivityDto[];
}

export type ResidentMealRequestType = "ENROLL" | "PAUSE" | "RESUME" | "CANCEL";

export interface ResidentMealScheduleEntryDto {
  id: EntityId;
  scheduleReference: string;
  scheduleDate: ISODateString;
  dayCode: MealDayCode;
  dayLabel: string;
  slotCode: MealSlotCode;
  slotLabel: string;
  timeWindow: string;
  mealName: string;
  description: string;
  dietType: MealDietType;
  dietLabel: string;
  publishStatus: "PUBLISHED";
  isDemoMock: true;
}

export interface ResidentMealPlanDto {
  id: EntityId;
  planReference: string;
  name: string;
  description: string;
  includedSlots: MealSlotCode[];
  dietType: MealDietType;
  monthlyPrice: number;
  billingInterval: OwnerMealPlanBillingInterval;
  isDemoMock: true;
}

export interface ResidentMealSubscriptionDto {
  id: EntityId;
  subscriptionReference: string;
  mealPlanId: EntityId;
  mealPlanReference: string;
  mealPlanName: string;
  planPrice: number;
  billingInterval: OwnerMealPlanBillingInterval;
  startDate: ISODateString;
  endDate?: ISODateString;
  status: MealSubscriptionStatus;
  isDemoMock: true;
}

export interface ResidentMealAttendanceDto {
  id: EntityId;
  attendanceReference: string;
  attendanceDate: ISODateString;
  slotCode: MealSlotCode;
  slotLabel: string;
  status: MealAttendanceStatus;
  isDemoMock: true;
}

/**
 * Resident-facing meal request DTO (strictly omits tenant orgId, resident/property store IDs,
 * and internal owner decision / resulting subscription metadata).
 */
export interface ResidentMealRequestDto {
  id: EntityId;
  requestReference: string;
  requestType: ResidentMealRequestType;
  mealPlanId?: EntityId;
  mealPlanName?: string;
  preferredStartDate?: ISODateString;
  dietaryPreference?: string;
  reason: string;
  status: ResidentRequestReviewStatus;
  createdAtIso: ISODateString;
  reviewedAtIso?: ISODateString;
  isDemoMock: true;
}

/**
 * Internal runtime store & owner-review record for resident meal requests.
 */
export interface StoredResidentMealRequestRecord extends ResidentMealRequestDto {
  orgId: EntityId;
  residentId: EntityId;
  residentReference: string;
  residentName: string;
  propertyId: EntityId;
  reviewedBy?: string;
  ownerDecisionNote?: string;
  resultingSubscriptionId?: EntityId;
}

export interface OwnerResidentMealRequestViewDto {
  id: EntityId;
  requestReference: string;
  orgId: EntityId;
  residentId: EntityId;
  residentReference: string;
  residentName: string;
  propertyId: EntityId;
  propertyName: string;
  requestType: ResidentMealRequestType;
  mealPlanId?: EntityId;
  mealPlanName?: string;
  preferredStartDate?: ISODateString;
  dietaryPreference?: string;
  reason: string;
  currentSubscriptionStatus: MealSubscriptionStatus | "NONE";
  currentSubscriptionPlanName?: string;
  status: ResidentRequestReviewStatus;
  createdAtIso: ISODateString;
  reviewedAtIso?: ISODateString;
  reviewedBy?: string;
  ownerDecisionNote?: string;
  resultingSubscriptionId?: EntityId;
  isDemoMock: true;
}

export interface OwnerMealRequestListResultDto {
  items: OwnerResidentMealRequestViewDto[];
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  withdrawnCount: number;
}

export interface ReviewOwnerMealRequestInput {
  propertyId: EntityId;
  requestId: EntityId;
  decision: OwnerRequestDecision;
  decisionNote?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface ResidentDashboardDto {
  resident: {
    id: EntityId;
    residentReference: string;
    fullName: string;
    firstName: string;
    phone: string;
    email?: string;
    residentStatus: OwnerResidentStatus;
    origin: OwnerResidentOrigin;
  };
  property: {
    id: EntityId;
    code: string;
    name: string;
    slug: string;
    locality: string;
    city: string;
    accommodationTypeLabel: string;
    contactPhone: string;
    contactEmail?: string;
  };
  stay: {
    roomCategoryId: EntityId;
    roomCategoryName: string;
    sharingLabel: string;
    occupancyMode: "PER_BED" | "EXCLUSIVE_ROOM";
    assignedRoomNo?: string;
    assignedBedLabel?: string;
    moveInDate: ISODateString;
    actualCheckInDate?: ISODateString;
    expectedMoveOutDate?: ISODateString;
    actualMoveOutDate?: ISODateString;
    noticeDate?: ISODateString;
    onboardingStatusLabel?: string;
    monthlyRent: number;
    securityDeposit?: number;
  };
  billing: {
    totalPayable: number;
    totalPaid: number;
    outstandingAmount: number;
    paymentStatus: BookingPaymentStatus | "NO_LINKED_BOOKING";
    nextPaymentDueDate?: ISODateString;
    hasLinkedBooking: boolean;
    linkedBookingReference?: string;
    recentPayments: ResidentPaymentRecordDto[];
  };
  meals: {
    mealsServiceEnabled: boolean;
    activeSubscription?: ResidentMealSubscriptionDto;
    pendingRequest?: ResidentMealRequestDto;
    todayPublishedMeals: ResidentMealScheduleEntryDto[];
  };
  serviceRequests: {
    openCount: number;
    resolvedCount: number;
    recentRequests: ResidentServiceRequestDto[];
  };
  pendingMoveOutRequest?: ResidentMoveOutRequestDto;
}

export interface ResidentStayDetailsDto {
  residentId: EntityId;
  residentReference: string;
  fullName: string;
  residentStatus: OwnerResidentStatus;
  property: {
    id: EntityId;
    code: string;
    name: string;
    slug: string;
    locality: string;
    city: string;
    accommodationTypeLabel: string;
    publicAddressNote: string;
    contactPhone: string;
    contactEmail?: string;
  };
  roomCategoryName: string;
  sharingLabel: string;
  occupancyMode: "PER_BED" | "EXCLUSIVE_ROOM";
  assignedRoomNo?: string;
  assignedBedLabel?: string;
  moveInDate: ISODateString;
  actualCheckInDate?: ISODateString;
  expectedMoveOutDate?: ISODateString;
  actualMoveOutDate?: ISODateString;
  noticeDate?: ISODateString;
  onboardingStatusLabel?: string;
  noticeReason?: string;
  monthlyRent: number;
  securityDeposit?: number;
  includedServices: string[];
  houseRules: PublicPropertyHouseRulesDto;
  moveOutRequests: ResidentMoveOutRequestDto[];
  canSubmitMoveOutRequest: boolean;
  renewalRequests: ResidentRenewalRequestDto[];
  canSubmitRenewalRequest: boolean;
  renewalIneligibilityReason?: string;
}

export interface ResidentPaymentsWorkspaceDto {
  residentReference: string;
  propertyName: string;
  hasLinkedBooking: boolean;
  linkedBookingReference?: string;
  totalPayable: number;
  totalPaid: number;
  outstandingAmount: number;
  paymentStatus: BookingPaymentStatus | "NO_LINKED_BOOKING";
  nextPaymentDueDate?: ISODateString;
  payments: ResidentPaymentRecordDto[];
  demoLimitationNote: string;
}

export interface ResidentServiceRequestsWorkspaceDto {
  residentReference: string;
  residentStatus: OwnerResidentStatus;
  canSubmitOperationalRequests: boolean;
  propertyId: EntityId;
  propertyName: string;
  assignedRoomNo?: string;
  requests: ResidentServiceRequestDto[];
  categoryOptions: DynamicMasterOptionDto[];
  allowedPriorities: ServiceRequestPriority[];
}

export interface ResidentMealsWorkspaceDto {
  propertyId: EntityId;
  propertyName: string;
  residentStatus: OwnerResidentStatus;
  canSubmitOperationalRequests: boolean;
  mealsServiceEnabled: boolean;
  mealPolicyNote: string;
  weeklySchedules: ResidentMealScheduleEntryDto[];
  availablePlans: ResidentMealPlanDto[];
  currentSubscription?: ResidentMealSubscriptionDto;
  subscriptionHistory: ResidentMealSubscriptionDto[];
  attendanceHistory: ResidentMealAttendanceDto[];
  mealRequests: ResidentMealRequestDto[];
}

export interface ResidentAnnouncementItemDto {
  id: string;
  title: string;
  summary: string;
  publishedAtIso: ISODateString;
}

export interface ResidentNoticesWorkspaceDto {
  property: {
    id: EntityId;
    name: string;
    locality: string;
    city: string;
    publicAddressNote: string;
    contactPhone: string;
    contactEmail?: string;
  };
  announcements: ResidentAnnouncementItemDto[];
  houseRules: PublicPropertyHouseRulesDto;
  customRuleHighlights: Array<{ id: string; title: string; summary: string }>;
  mealsServiceEnabled: boolean;
  mealPolicyNote: string;
  facilities: PublicAmenityDto[];
}

export interface ResidentProfileDto {
  residentId: EntityId;
  residentReference: string;
  fullName: string;
  phone: string;
  email: string;
  permanentAddress: string;
  propertyId: EntityId;
  propertyName: string;
  propertyCode: string;
  residentStatus: OwnerResidentStatus;
  demoAccountEmail: string;
  demoRoleLabel: string;
}

export interface RequestResidentMoveOutNoticeInput {
  expectedMoveOutDate: ISODateString;
  reason: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface CreateResidentServiceRequestInput {
  title: string;
  description: string;
  categoryCode: string;
  priority: ServiceRequestPriority;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface AddResidentServiceFollowUpInput {
  requestId: EntityId;
  noteText: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface SubmitResidentMealRequestInput {
  requestType: ResidentMealRequestType;
  mealPlanId?: EntityId;
  preferredStartDate?: ISODateString;
  dietaryPreference?: string;
  reason: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface UpdateResidentSelfProfileInput {
  phone: string;
  email?: string;
  permanentAddress?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}
