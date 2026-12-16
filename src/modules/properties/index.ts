import { masterService, propertyService } from "@/mock/services/portal-services";
import type {
  DynamicMasterCategorySummaryDto,
  DynamicMasterOptionDto,
  MasterGroupType,
  OrganizationBrandingDto,
  OrganizationDto,
  OrganizationStatus,
  OrganizationSubscriptionMetaDto,
  OrganizationSupportContactDto,
  OrgMembershipDto,
  PropertySummaryDto,
} from "@/types/entities";

export { propertyService, masterService };
export type {
  OrganizationDto,
  OrganizationStatus,
  OrganizationBrandingDto,
  OrganizationSupportContactDto,
  OrganizationSubscriptionMetaDto,
  OrgMembershipDto,
  PropertySummaryDto,
  DynamicMasterCategorySummaryDto,
  DynamicMasterOptionDto,
  MasterGroupType,
};

export const PROPERTIES_MODULE = {
  key: "properties",
  label: "Properties & Dynamic Masters",
  permissions: ["property.manage"] as const,
} as const;
