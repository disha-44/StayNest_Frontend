import { loginFormSchema, type LoginFormValues } from "@/lib/validations/common";
import { authService } from "@/mock/services/portal-services";
import type { RoleCode, PermissionCode } from "@/types/common";
import type {
  DemoAccountKind,
  DemoSessionAccountDto,
  OrganizationStatus,
  OrgMembershipDto,
  OrgMembershipStatus,
  OrgPropertyScopeMode,
  ResidentDemoAccountDto,
  UserSessionDto,
} from "@/types/entities";

export { authService, loginFormSchema };
export type {
  LoginFormValues,
  DemoAccountKind,
  DemoSessionAccountDto,
  ResidentDemoAccountDto,
  UserSessionDto,
  OrgMembershipDto,
  OrgMembershipStatus,
  OrgPropertyScopeMode,
  OrganizationStatus,
  RoleCode,
  PermissionCode,
};

export const AUTH_MODULE = {
  key: "auth",
  label: "Authentication & Session",
  routes: ["/login"] as const,
} as const;
