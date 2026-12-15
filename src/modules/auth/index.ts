import { loginFormSchema, type LoginFormValues } from "@/lib/validations/common";
import { authService } from "@/mock/services/portal-services";
import type { RoleCode, PermissionCode } from "@/types/common";
import type { ResidentDemoAccountDto, UserSessionDto } from "@/types/entities";

export { authService, loginFormSchema };
export type { LoginFormValues, ResidentDemoAccountDto, UserSessionDto, RoleCode, PermissionCode };

export const AUTH_MODULE = {
  key: "auth",
  label: "Authentication & Session",
  routes: ["/login"] as const,
} as const;
