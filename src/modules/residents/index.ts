export {
  getAllowedResidentTransitions,
  ownerResidentFormSchema,
  residentMoveOutNoticeSchema,
  type OwnerResidentFormValues,
  type ResidentMoveOutNoticeValues,
} from "@/lib/validations/resident";
export {
  residentMealRequestFormSchema,
  residentMoveOutRequestSchema,
  residentProfileFormSchema,
  residentServiceFollowUpSchema,
  residentServiceRequestFormSchema,
  type ResidentMealRequestFormValues,
  type ResidentMoveOutRequestFormValues,
  type ResidentProfileFormValues,
  type ResidentServiceFollowUpFormValues,
  type ResidentServiceRequestFormValues,
} from "@/lib/validations/resident-portal";
export {
  portalOverviewService,
  residentPortalService,
  residentService,
} from "@/mock/services/portal-services";
export type {
  AddResidentServiceFollowUpInput,
  CreateResidentServiceRequestInput,
  OnboardResidentFromBookingInput,
  OwnerBookingDto,
  OwnerResidentDto,
  OwnerResidentListResultDto,
  OwnerResidentOrigin,
  OwnerResidentQueryParams,
  OwnerResidentSortOption,
  OwnerResidentStatus,
  OwnerResidentSummaryDto,
  OwnerRoomCategoryOptionDto,
  RecordResidentNoticeInput,
  RequestResidentMoveOutNoticeInput,
  ResidentActivityEntryDto,
  ResidentAnnouncementItemDto,
  ResidentDashboardDto,
  ResidentDemoAccountDto,
  ResidentEmergencyContactDto,
  ResidentMealRequestDto,
  ResidentMealRequestType,
  ResidentMealsWorkspaceDto,
  ResidentMoveOutRequestDto,
  ResidentNoticesWorkspaceDto,
  ResidentPaymentRecordDto,
  ResidentPaymentsWorkspaceDto,
  ResidentPortalSummaryDto,
  ResidentProfileDto,
  ResidentServiceRequestActivityDto,
  ResidentServiceRequestDto,
  ResidentServiceRequestsWorkspaceDto,
  ResidentStayDetailsDto,
  SaveOwnerResidentInput,
  SubmitResidentMealRequestInput,
  TransitionResidentStatusInput,
  UpdateResidentSelfProfileInput,
} from "@/types/entities";

export type StayStatus =
  | "PENDING_CHECKIN"
  | "ACTIVE"
  | "NOTICE_PERIOD"
  | "MOVED_OUT"
  | "CANCELLED"
  | "INACTIVE";

export const RESIDENTS_MODULE = {
  key: "residents",
  label: "Residents",
  permissions: ["resident.view", "resident.manage", "stay.checkin"] as const,
} as const;
