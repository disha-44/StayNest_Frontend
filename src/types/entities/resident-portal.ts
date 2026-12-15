import type { CurrencyCode, EntityId, ISODateString } from "@/types/common";
import type {
  BookingPaymentStatus,
  DynamicMasterOptionDto,
  OwnerMealAttendanceDto,
  OwnerMealPlanDto,
  OwnerMealScheduleEntryDto,
  OwnerMealSubscriptionDto,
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

export interface ResidentMoveOutRequestDto {
  id: EntityId;
  requestReference: string;
  residentId: EntityId;
  residentReference: string;
  propertyId: EntityId;
  expectedMoveOutDate: ISODateString;
  reason: string;
  status: "PENDING_OWNER_REVIEW" | "PROCESSED";
  createdAtIso: ISODateString;
  isDemoMock: true;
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

export interface ResidentMealRequestDto {
  id: EntityId;
  requestReference: string;
  residentId: EntityId;
  residentReference: string;
  residentName: string;
  propertyId: EntityId;
  requestType: ResidentMealRequestType;
  mealPlanId?: EntityId;
  mealPlanName?: string;
  preferredStartDate?: ISODateString;
  dietaryPreference?: string;
  reason: string;
  status: "PENDING_OWNER_REVIEW" | "CANCELLED_BY_RESIDENT";
  createdAtIso: ISODateString;
  isDemoMock: true;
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
    expectedMoveOutDate?: ISODateString;
    noticeDate?: ISODateString;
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
    activeSubscription?: OwnerMealSubscriptionDto;
    pendingRequest?: ResidentMealRequestDto;
    todayPublishedMeals: OwnerMealScheduleEntryDto[];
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
  expectedMoveOutDate?: ISODateString;
  noticeDate?: ISODateString;
  noticeReason?: string;
  monthlyRent: number;
  securityDeposit?: number;
  includedServices: string[];
  houseRules: PublicPropertyHouseRulesDto;
  moveOutRequests: ResidentMoveOutRequestDto[];
  canSubmitMoveOutRequest: boolean;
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
  mealsServiceEnabled: boolean;
  mealPolicyNote: string;
  weeklySchedules: OwnerMealScheduleEntryDto[];
  availablePlans: OwnerMealPlanDto[];
  currentSubscription?: OwnerMealSubscriptionDto;
  subscriptionHistory: OwnerMealSubscriptionDto[];
  attendanceHistory: OwnerMealAttendanceDto[];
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
