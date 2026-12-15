export {
  ALLOWED_SERVICE_REQUEST_TRANSITIONS,
  createServiceRequestSchema,
  getAllowedServiceRequestTransitions,
  isServiceRequestAssignable,
  isServiceRequestUnresolved,
  SERVICE_REQUEST_PRIORITIES,
  serviceRequestWorkNoteSchema,
  type CreateServiceRequestFormValues,
  type ServiceRequestWorkNoteValues,
} from "@/lib/validations/service-request";
export { serviceRequestService } from "@/mock/services/portal-services";
export type {
  AddServiceRequestWorkNoteInput,
  AssignServiceRequestStaffInput,
  CreateOwnerServiceRequestInput,
  DynamicMasterOptionDto,
  OwnerServiceRequestDto,
  OwnerServiceRequestListResultDto,
  OwnerServiceRequestQueryParams,
  OwnerServiceRequestSortOption,
  OwnerServiceRequestSummaryDto,
  ServiceRequestActivityEntryDto,
  ServiceRequestActivityType,
  ServiceRequestPriority,
  ServiceRequestResidentOptionDto,
  ServiceRequestRoomOptionDto,
  ServiceRequestStaffOptionDto,
  ServiceRequestStatus,
  TransitionServiceRequestStatusInput,
  UpdateServiceRequestPriorityInput,
} from "@/types/entities";

export type ServiceTicketStatus =
  | "OPEN"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "CLOSED"
  | "REOPENED";

export const SERVICES_MODULE = {
  key: "services",
  label: "Service Requests & Maintenance",
  permissions: ["workorder.assign"] as const,
} as const;
