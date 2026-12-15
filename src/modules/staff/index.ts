export {
  getAllowedStaffTransitions,
  ownerStaffFormSchema,
  type OwnerStaffFormValues,
} from "@/lib/validations/staff";
export { portalOverviewService, staffService } from "@/mock/services/portal-services";
export type {
  DynamicMasterOptionDto,
  OwnerStaffListResultDto,
  OwnerStaffMemberDto,
  OwnerStaffQueryParams,
  OwnerStaffRoleCode,
  OwnerStaffSortOption,
  OwnerStaffStatus,
  OwnerStaffSummaryDto,
  SaveOwnerStaffInput,
  StaffActivityEntryDto,
  StaffPortalSummaryDto,
  TransitionStaffStatusInput,
} from "@/types/entities";

export const STAFF_MODULE = {
  key: "staff",
  label: "Staff Management",
  permissions: ["staff.manage", "workorder.assign"] as const,
} as const;
