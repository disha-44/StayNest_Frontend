import { MOCK_PLATFORM_ADMIN_ACCOUNT } from "@/mock/data/seed";
import {
  hydrateRuntimeStore,
  runtimeActiveSessionState,
  runtimeOrgMemberships,
  runtimeOrganizations,
  runtimeProperties,
  runtimeResidents,
} from "@/mock/repositories/booking-inventory-store";
import type { EntityId, PermissionCode, RoleCode } from "@/types/common";
import type {
  OrganizationDto,
  OrganizationStatus,
  OrgMembershipStatus,
  OrgPropertyScopeMode,
  OwnerResidentDto,
  PropertySummaryDto,
  UserSessionDto,
} from "@/types/entities";

/**
 * Centralized Tenant Context & Authorization Helpers (Phase B / Prompt 32).
 *
 * IMPORTANT SECURITY BOUNDARY NOTE:
 * This module implements deterministic client-side mock authorization from
 * runtime session state and seeded/runtime organization & membership records.
 * It NEVER accepts orgId, role, permissions, or property assignments from URLs,
 * forms, or request payloads. However, frontend checks are NOT production-grade
 * security — real backend Route Handlers and PostgreSQL Row-Level Security
 * MUST independently authenticate and authorize every request.
 */

export interface VerifiedCallerContext {
  userId: EntityId;
  orgId: EntityId;
  orgSlug: string;
  orgName: string;
  orgStatus: OrganizationStatus;
  membershipId?: EntityId;
  membershipStatus?: OrgMembershipStatus;
  role: RoleCode;
  permissions: PermissionCode[];
  propertyScopeMode: OrgPropertyScopeMode;
  assignedPropertyIds: EntityId[];
  activePropertyId: EntityId;
  residentId?: EntityId;
  residentReference?: string;
  isPlatformSuperAdmin: boolean;
  displayName: string;
  email: string;
  avatarInitials: string;
  actorLabel: string;
}

export type AuthFailureStatus = 401 | 403 | 404;

export type TenantContextResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: AuthFailureStatus; message: string };

export type WorkspacePortalTarget =
  | "admin"
  | "staff"
  | "portal"
  | "platform-admin";

export const OWNER_ADMIN_PORTAL_ROLES: ReadonlySet<RoleCode> = new Set([
  "ORG_OWNER",
  "ORG_ADMIN",
  "PROPERTY_MANAGER",
]);

export const OPERATIONAL_STAFF_PORTAL_ROLES: ReadonlySet<RoleCode> = new Set([
  "RECEPTIONIST",
  "ACCOUNTANT",
  "STOREKEEPER",
  "KITCHEN_STAFF",
  "HOUSEKEEPING",
  "SECURITY",
]);

export const OWNER_OR_STAFF_ROLES: ReadonlySet<RoleCode> = new Set([
  ...OWNER_ADMIN_PORTAL_ROLES,
  ...OPERATIONAL_STAFF_PORTAL_ROLES,
]);

export const NON_PLATFORM_ORG_PERMISSIONS: readonly PermissionCode[] = [
  "org.manage",
  "property.manage",
  "room.publish",
  "booking.create",
  "stay.checkin",
  "invoice.issue",
  "payment.record",
  "refund.approve",
  "stock.issue",
  "workorder.assign",
  "kyc.verify",
  "report.export",
  "cms.publish",
  "staff.manage",
];

/**
 * Route-level permission map for `/admin/*` sub-routes, aligned with `OWNER_NAV_ITEMS`.
 */
export const ADMIN_SECTION_REQUIRED_PERMISSION: Readonly<
  Record<string, PermissionCode>
> = {
  rooms: "room.publish",
  bookings: "booking.create",
  residents: "stay.checkin",
  finance: "invoice.issue",
  staff: "staff.manage",
  services: "workorder.assign",
  inventory: "stock.issue",
  meals: "stay.checkin",
  reports: "report.export",
  settings: "property.manage",
  masters: "org.manage",
  website: "cms.publish",
};

export function resolveAdminRouteRequiredPermission(
  pathname?: string,
): PermissionCode | undefined {
  if (!pathname) return undefined;
  const cleaned = pathname.split("?")[0]?.split("#")[0]?.replace(/\/+$/, "") ?? "";
  if (!cleaned.startsWith("/admin/")) {
    return undefined;
  }
  const rest = cleaned.slice("/admin/".length);
  const firstSegment = rest.split("/")[0] ?? "";
  if (!firstSegment) return undefined;
  return ADMIN_SECTION_REQUIRED_PERMISSION[firstSegment];
}

function checkAdminRouteAuthorization(
  caller: VerifiedCallerContext,
  pathname?: string,
): { ok: true; requiredPermission?: PermissionCode } | { ok: false; status: 403; message: string } {
  if (!pathname) return { ok: true };
  const cleaned = pathname.split("?")[0]?.split("#")[0]?.replace(/\/+$/, "") ?? "";
  if (!cleaned.startsWith("/admin/")) {
    return { ok: true };
  }
  const firstSegment = cleaned.slice("/admin/".length).split("/")[0] ?? "";
  if (!firstSegment) return { ok: true };

  if (firstSegment === "meals") {
    const allowed =
      hasCallerPermission(caller, "property.manage") ||
      hasCallerPermission(caller, "stay.checkin");
    if (!allowed) {
      return {
        ok: false,
        status: 403,
        message:
          'Access denied: Meals & Dining requires "property.manage" or "stay.checkin" permission.',
      };
    }
    return {
      ok: true,
      requiredPermission: hasCallerPermission(caller, "property.manage")
        ? "property.manage"
        : "stay.checkin",
    };
  }

  if (firstSegment === "masters") {
    const isOrgAdminRole = caller.role === "ORG_OWNER" || caller.role === "ORG_ADMIN";
    if (!isOrgAdminRole || !hasCallerPermission(caller, "org.manage")) {
      return {
        ok: false,
        status: 403,
        message:
          'Access denied: Organization Dynamic Masters require Owner/Org Admin authority with "org.manage" permission.',
      };
    }
    return { ok: true, requiredPermission: "org.manage" };
  }

  if (firstSegment === "settings") {
    const canProp = hasCallerPermission(caller, "property.manage");
    const canOrg =
      (caller.role === "ORG_OWNER" || caller.role === "ORG_ADMIN") &&
      hasCallerPermission(caller, "org.manage");
    if (!canProp && !canOrg) {
      return {
        ok: false,
        status: 403,
        message:
          'Access denied: Settings & Configuration require "property.manage" or organization "org.manage" permission.',
      };
    }
    return {
      ok: true,
      requiredPermission: canProp ? "property.manage" : "org.manage",
    };
  }

  const routePermission = ADMIN_SECTION_REQUIRED_PERMISSION[firstSegment];
  if (routePermission && !hasCallerPermission(caller, routePermission)) {
    return {
      ok: false,
      status: 403,
      message: `Access denied: your account lacks "${routePermission}" permission for this section.`,
    };
  }
  return { ok: true, requiredPermission: routePermission };
}

function checkStaffRouteAuthorization(
  caller: VerifiedCallerContext,
  pathname?: string,
): { ok: true; requiredPermission?: PermissionCode } | { ok: false; status: 403; message: string } {
  if (!pathname) return { ok: true };
  const [rawPath, rawQuery = ""] = pathname.split("#")[0]?.split("?") ?? [""];
  const cleanedPath = rawPath.replace(/\/+$/, "");
  const querySection = new URLSearchParams(rawQuery).get("section")?.trim().toLowerCase() ?? "";
  let section = querySection;
  if (cleanedPath.startsWith("/staff/")) {
    section = cleanedPath.slice("/staff/".length).split("/")[0]?.toLowerCase() ?? "";
  }
  if (!section || section === "shift" || section === "profile") {
    return { ok: true };
  }

  if (section === "tasks") {
    const ok =
      hasCallerPermission(caller, "workorder.assign") ||
      hasCallerPermission(caller, "stay.checkin") ||
      hasCallerPermission(caller, "booking.create");
    return ok
      ? { ok: true }
      : {
          ok: false,
          status: 403,
          message:
            'Access denied: Staff assigned tasks require "workorder.assign", "stay.checkin", or "booking.create" permission.',
        };
  }

  if (section === "services") {
    const ok =
      ["RECEPTIONIST", "HOUSEKEEPING", "SECURITY"].includes(caller.role) &&
      hasCallerPermission(caller, "workorder.assign");
    return ok
      ? { ok: true, requiredPermission: "workorder.assign" }
      : {
          ok: false,
          status: 403,
          message:
            'Access denied: Service queue requires operational service role and "workorder.assign" permission.',
        };
  }

  if (section === "stock" || section === "inventory") {
    const ok =
      ["STOREKEEPER", "HOUSEKEEPING", "KITCHEN_STAFF"].includes(caller.role) &&
      hasCallerPermission(caller, "stock.issue");
    return ok
      ? { ok: true, requiredPermission: "stock.issue" }
      : {
          ok: false,
          status: 403,
          message:
            'Access denied: Stock issues require Storekeeper/Housekeeping/Kitchen role and "stock.issue" permission.',
        };
  }

  if (section === "meals" || section === "kitchen") {
    const ok = caller.role === "KITCHEN_STAFF";
    return ok
      ? { ok: true }
      : {
          ok: false,
          status: 403,
          message:
            "Access denied: Kitchen & meals operations are restricted to Kitchen Staff accounts.",
        };
  }

  if (section === "finance") {
    const ok =
      ["ACCOUNTANT", "RECEPTIONIST"].includes(caller.role) &&
      (hasCallerPermission(caller, "invoice.issue") ||
        hasCallerPermission(caller, "payment.record"));
    return ok
      ? {
          ok: true,
          requiredPermission: hasCallerPermission(caller, "invoice.issue")
            ? "invoice.issue"
            : "payment.record",
        }
      : {
          ok: false,
          status: 403,
          message:
            'Access denied: Accounts & billing require Accountant/Receptionist role with "invoice.issue" or "payment.record" permission.',
        };
  }

  if (section === "bookings") {
    const ok =
      caller.role === "RECEPTIONIST" &&
      hasCallerPermission(caller, "booking.create");
    return ok
      ? { ok: true, requiredPermission: "booking.create" }
      : {
          ok: false,
          status: 403,
          message:
            'Access denied: Front-desk booking operations require Receptionist role with "booking.create" permission.',
        };
  }

  if (section === "residents") {
    const ok =
      caller.role === "RECEPTIONIST" &&
      hasCallerPermission(caller, "stay.checkin");
    return ok
      ? { ok: true, requiredPermission: "stay.checkin" }
      : {
          ok: false,
          status: 403,
          message:
            'Access denied: Resident check-in operations require Receptionist role with "stay.checkin" permission.',
        };
  }

  if (section === "gate") {
    const ok =
      caller.role === "SECURITY" &&
      hasCallerPermission(caller, "workorder.assign");
    return ok
      ? { ok: true, requiredPermission: "workorder.assign" }
      : {
          ok: false,
          status: 403,
          message:
            'Access denied: Gate register is restricted to Security accounts with "workorder.assign" permission.',
        };
  }

  return {
    ok: false,
    status: 403,
    message:
      "Access denied: this route or organization administration section is unavailable in Staff Portal.",
  };
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "SN";
}

function resolvePermittedPropertiesForOrgScope(
  orgId: EntityId,
  scopeMode: OrgPropertyScopeMode,
  assignedPropertyIds: EntityId[],
): EntityId[] {
  const orgPropertyIds = runtimeProperties
    .filter((p) => p.orgId === orgId)
    .map((p) => p.id);
  const orgPropSet = new Set(orgPropertyIds);

  if (scopeMode === "ALL_ORG_PROPERTIES") {
    return orgPropertyIds;
  }
  return assignedPropertyIds.filter((id) => orgPropSet.has(id));
}

function validateActiveOrganization(
  orgId: EntityId | null | undefined,
): TenantContextResult<OrganizationDto> {
  if (!orgId) {
    return {
      ok: false,
      status: 401,
      message: "No organization context is associated with the active session.",
    };
  }
  const org = runtimeOrganizations.find((o) => o.id === orgId);
  if (!org) {
    return {
      ok: false,
      status: 403,
      message: "Organization could not be verified.",
    };
  }
  if (org.status !== "ACTIVE") {
    return {
      ok: false,
      status: 403,
      message: `Organization "${org.name}" is currently ${org.status.toLowerCase()} and cannot access active workspace operations.`,
    };
  }
  return { ok: true, data: org };
}

/**
 * Resolves the current verified caller context strictly from active runtime session state
 * and authoritative organization/membership/resident records.
 */
export function resolveCallerContext(): TenantContextResult<VerifiedCallerContext> {
  hydrateRuntimeStore();

  const state = runtimeActiveSessionState;
  if (
    state.sessionOrigin === "LOGGED_OUT" ||
    state.accountKind === "NONE" ||
    !state.userId
  ) {
    return {
      ok: false,
      status: 401,
      message: "Active demo session is required. Sign in via /login to continue.",
    };
  }

  if (state.accountKind === "PLATFORM_ADMIN") {
    if (
      !state.isPlatformSuperAdmin ||
      state.userId !== MOCK_PLATFORM_ADMIN_ACCOUNT.userId ||
      state.membershipId !== null
    ) {
      return {
        ok: false,
        status: 403,
        message: "Platform administrator session failed integrity validation.",
      };
    }
    return {
      ok: true,
      data: {
        userId: MOCK_PLATFORM_ADMIN_ACCOUNT.userId,
        orgId: "platform",
        orgSlug: "staynest-platform",
        orgName: "StayNest Platform Control Plane",
        orgStatus: "ACTIVE",
        role: "PLATFORM_SUPER_ADMIN",
        permissions: ["platform.manage"],
        propertyScopeMode: "ASSIGNED_PROPERTIES",
        assignedPropertyIds: [],
        activePropertyId: "",
        isPlatformSuperAdmin: true,
        displayName: MOCK_PLATFORM_ADMIN_ACCOUNT.displayName,
        email: MOCK_PLATFORM_ADMIN_ACCOUNT.email,
        avatarInitials: MOCK_PLATFORM_ADMIN_ACCOUNT.avatarInitials,
        actorLabel: `${MOCK_PLATFORM_ADMIN_ACCOUNT.displayName} (Platform Admin)`,
      },
    };
  }

  if (state.accountKind === "ORG_MEMBER") {
    if (state.isPlatformSuperAdmin) {
      return {
        ok: false,
        status: 403,
        message: "Organization accounts cannot hold platform administrator privileges.",
      };
    }
    if (!state.membershipId) {
      return {
        ok: false,
        status: 401,
        message: "Active organization membership could not be resolved.",
      };
    }

    const membership = runtimeOrgMemberships.find(
      (m) => m.membershipId === state.membershipId,
    );
    if (!membership) {
      return {
        ok: false,
        status: 401,
        message: "Active organization membership was not found.",
      };
    }

    if (membership.userId !== state.userId) {
      return {
        ok: false,
        status: 403,
        message: "Session user identity does not match organization membership.",
      };
    }

    if (!state.orgId || membership.orgId !== state.orgId) {
      return {
        ok: false,
        status: 403,
        message: "Session organization context could not be matched to membership organization.",
      };
    }

    if (membership.status !== "ACTIVE") {
      return {
        ok: false,
        status: 403,
        message: `Organization membership is currently ${membership.status.toLowerCase()}.`,
      };
    }

    const orgCheck = validateActiveOrganization(membership.orgId);
    if (!orgCheck.ok) return orgCheck;
    const org = orgCheck.data;

    if (
      membership.role === "PLATFORM_SUPER_ADMIN" ||
      membership.permissions.includes("platform.manage")
    ) {
      return {
        ok: false,
        status: 403,
        message: "Platform administrator permissions are disallowed on organization memberships.",
      };
    }

    if (!OWNER_OR_STAFF_ROLES.has(membership.role)) {
      return {
        ok: false,
        status: 403,
        message: `Role "${membership.role}" is not permitted for organization workspace access.`,
      };
    }

    const permittedPropertyIds = resolvePermittedPropertiesForOrgScope(
      org.id,
      membership.propertyScopeMode,
      membership.assignedPropertyIds,
    );
    if (
      state.activePropertyId &&
      !permittedPropertyIds.includes(state.activePropertyId)
    ) {
      const targetProp = runtimeProperties.find(
        (p) => p.id === state.activePropertyId,
      );
      if (targetProp && targetProp.orgId !== org.id) {
        return {
          ok: false,
          status: 403,
          message: "Session active property belongs to a different organization.",
        };
      }
    }
    const activePropertyId =
      state.activePropertyId && permittedPropertyIds.includes(state.activePropertyId)
        ? state.activePropertyId
        : (permittedPropertyIds[0] ?? "");

    const roleSuffix =
      membership.role === "ORG_OWNER"
        ? "Owner"
        : membership.role === "ORG_ADMIN"
          ? "Org Admin"
          : membership.role.replaceAll("_", " ");

    return {
      ok: true,
      data: {
        userId: membership.userId,
        orgId: org.id,
        orgSlug: org.slug,
        orgName: org.name,
        orgStatus: org.status,
        membershipId: membership.membershipId,
        membershipStatus: membership.status,
        role: membership.role,
        permissions: membership.permissions.filter((p) => p !== "platform.manage"),
        propertyScopeMode: membership.propertyScopeMode,
        assignedPropertyIds: permittedPropertyIds,
        activePropertyId,
        isPlatformSuperAdmin: false,
        displayName: membership.displayName,
        email: membership.email,
        avatarInitials: membership.avatarInitials,
        actorLabel: `${membership.displayName} (${roleSuffix})`,
      },
    };
  }

  // accountKind === "RESIDENT"
  if (state.isPlatformSuperAdmin || state.membershipId !== null) {
    return {
      ok: false,
      status: 403,
      message: "Resident session cannot carry organization membership or platform privileges.",
    };
  }

  if (!state.residentId) {
    return {
      ok: false,
      status: 401,
      message: "No active resident identity found in session.",
    };
  }

  const resident = runtimeResidents.find((r) => r.id === state.residentId);
  if (!resident) {
    return {
      ok: false,
      status: 401,
      message: "Authenticated resident identity could not be verified.",
    };
  }

  if (
    resident.residentStatus === "CANCELLED" ||
    resident.residentStatus === "INACTIVE"
  ) {
    return {
      ok: false,
      status: 403,
      message: `Resident portal access is unavailable for ${resident.residentStatus.toLowerCase()} accounts.`,
    };
  }

  if (!state.orgId || resident.orgId !== state.orgId) {
    return {
      ok: false,
      status: 403,
      message: "Session organization context does not match resident stay organization.",
    };
  }

  const orgCheck = validateActiveOrganization(resident.orgId);
  if (!orgCheck.ok) return orgCheck;
  const org = orgCheck.data;

  const property = runtimeProperties.find((p) => p.id === resident.propertyId);
  if (!property) {
    return {
      ok: false,
      status: 404,
      message: "Assigned resident property record was not found.",
    };
  }

  if (property.orgId !== org.id) {
    return {
      ok: false,
      status: 403,
      message: "Resident stay property organization mismatch.",
    };
  }

  return {
    ok: true,
    data: {
      userId: `usr_${resident.id}`,
      orgId: org.id,
      orgSlug: org.slug,
      orgName: org.name,
      orgStatus: org.status,
      role: "RESIDENT",
      permissions: [],
      propertyScopeMode: "ASSIGNED_PROPERTIES",
      assignedPropertyIds: [property.id],
      activePropertyId: property.id,
      residentId: resident.id,
      residentReference: resident.residentReference,
      isPlatformSuperAdmin: false,
      displayName: resident.fullName,
      email:
        resident.email ?? `${resident.residentReference.toLowerCase()}@example.test`,
      avatarInitials: computeInitials(resident.fullName),
      actorLabel: `${resident.fullName} (Resident)`,
    },
  };
}

export function assertSameOrg(
  caller: VerifiedCallerContext,
  entityOrgId: EntityId | undefined | null,
  entityLabel = "resource",
): TenantContextResult<true> {
  if (caller.isPlatformSuperAdmin) {
    return {
      ok: false,
      status: 403,
      message: `Platform administrator accounts cannot directly access organization-scoped ${entityLabel} via organization APIs.`,
    };
  }
  if (!entityOrgId || entityOrgId !== caller.orgId) {
    return {
      ok: false,
      status: 403,
      message: `Cross-organization access denied for ${entityLabel}.`,
    };
  }
  return { ok: true, data: true };
}

export function doesPropertyBelongToOrg(
  propertyId: EntityId,
  orgId: EntityId,
): boolean {
  const property = runtimeProperties.find((p) => p.id === propertyId);
  return Boolean(property && property.orgId === orgId);
}

export function canCallerAccessProperty(
  caller: VerifiedCallerContext,
  propertyId: EntityId,
): boolean {
  if (caller.isPlatformSuperAdmin) return false;
  const property = runtimeProperties.find((p) => p.id === propertyId);
  if (!property || property.orgId !== caller.orgId) {
    return false;
  }
  if (caller.propertyScopeMode === "ALL_ORG_PROPERTIES") {
    return true;
  }
  return caller.assignedPropertyIds.includes(propertyId);
}

export function hasCallerPermission(
  caller: VerifiedCallerContext,
  permission: PermissionCode,
): boolean {
  if (permission === "platform.manage") {
    return caller.isPlatformSuperAdmin && caller.permissions.includes("platform.manage");
  }
  return !caller.isPlatformSuperAdmin && caller.permissions.includes(permission);
}

export function doesResidentBelongToOrg(
  residentId: EntityId,
  orgId: EntityId,
): boolean {
  const resident = runtimeResidents.find((r) => r.id === residentId);
  return Boolean(resident && resident.orgId === orgId);
}

export function isCallerActiveResident(
  caller: VerifiedCallerContext,
  residentId: EntityId,
): boolean {
  return (
    caller.role === "RESIDENT" &&
    Boolean(caller.residentId) &&
    caller.residentId === residentId &&
    doesResidentBelongToOrg(residentId, caller.orgId)
  );
}

export function assertPropertyAccess(
  caller: VerifiedCallerContext,
  propertyId: EntityId,
): TenantContextResult<PropertySummaryDto> {
  const property = runtimeProperties.find((p) => p.id === propertyId);
  if (!property) {
    return {
      ok: false,
      status: 404,
      message: `Property "${propertyId}" was not found.`,
    };
  }
  const orgCheck = assertSameOrg(caller, property.orgId, "property");
  if (!orgCheck.ok) return orgCheck;

  if (!canCallerAccessProperty(caller, property.id)) {
    return {
      ok: false,
      status: 403,
      message: "Active account is not assigned to access this property.",
    };
  }

  return { ok: true, data: property };
}

export function requireOwnerOrStaffAccess(options?: {
  propertyId?: EntityId;
  requiredPermission?: PermissionCode;
  allowedRoles?: RoleCode[];
}): TenantContextResult<{
  caller: VerifiedCallerContext;
  property?: PropertySummaryDto;
}> {
  const callerRes = resolveCallerContext();
  if (!callerRes.ok) return callerRes;
  const caller = callerRes.data;

  if (caller.isPlatformSuperAdmin) {
    return {
      ok: false,
      status: 403,
      message:
        "Platform administrator accounts must use platform-admin operations instead of organization ERP endpoints.",
    };
  }

  if (caller.role === "RESIDENT" || !OWNER_OR_STAFF_ROLES.has(caller.role)) {
    return {
      ok: false,
      status: 403,
      message: "This operation requires an active organization owner or staff account.",
    };
  }

  if (options?.allowedRoles && !options.allowedRoles.includes(caller.role)) {
    return {
      ok: false,
      status: 403,
      message: `Role "${caller.role}" is not authorized for this operation.`,
    };
  }

  if (
    options?.requiredPermission &&
    !hasCallerPermission(caller, options.requiredPermission)
  ) {
    return {
      ok: false,
      status: 403,
      message: `Insufficient permission: requires "${options.requiredPermission}".`,
    };
  }

  if (options?.propertyId) {
    const propRes = assertPropertyAccess(caller, options.propertyId);
    if (!propRes.ok) return propRes;
    return { ok: true, data: { caller, property: propRes.data } };
  }

  return { ok: true, data: { caller } };
}

export function requireResidentAccess(options?: {
  residentId?: EntityId;
  propertyId?: EntityId;
}): TenantContextResult<{
  caller: VerifiedCallerContext;
  resident: OwnerResidentDto;
  property: PropertySummaryDto;
}> {
  const callerRes = resolveCallerContext();
  if (!callerRes.ok) return callerRes;
  const caller = callerRes.data;

  if (caller.isPlatformSuperAdmin || caller.role !== "RESIDENT" || !caller.residentId) {
    return {
      ok: false,
      status: 403,
      message: "This resource is strictly restricted to the authenticated Resident Portal user.",
    };
  }

  if (options?.residentId && options.residentId !== caller.residentId) {
    return {
      ok: false,
      status: 403,
      message: "Access denied: residents cannot inspect or modify another resident's records.",
    };
  }

  const resident = runtimeResidents.find((r) => r.id === caller.residentId);
  if (!resident) {
    return {
      ok: false,
      status: 401,
      message: "Resident profile could not be verified.",
    };
  }

  const orgCheck = assertSameOrg(caller, resident.orgId, "resident profile");
  if (!orgCheck.ok) return orgCheck;

  const property = runtimeProperties.find((p) => p.id === resident.propertyId);
  if (!property) {
    return {
      ok: false,
      status: 404,
      message: "Resident property record was not found.",
    };
  }

  const propOrgCheck = assertSameOrg(caller, property.orgId, "resident property");
  if (!propOrgCheck.ok) return propOrgCheck;

  if (options?.propertyId && options.propertyId !== property.id) {
    return {
      ok: false,
      status: 403,
      message: "Access denied: target property is outside the resident's active stay.",
    };
  }

  return { ok: true, data: { caller, resident, property } };
}

export function requirePlatformAdminAccess(): TenantContextResult<VerifiedCallerContext> {
  const callerRes = resolveCallerContext();
  if (!callerRes.ok) return callerRes;
  const caller = callerRes.data;

  if (
    !caller.isPlatformSuperAdmin ||
    caller.role !== "PLATFORM_SUPER_ADMIN" ||
    !hasCallerPermission(caller, "platform.manage")
  ) {
    return {
      ok: false,
      status: 403,
      message: "Platform administrator access is restricted to verified platform admin accounts.",
    };
  }

  return { ok: true, data: caller };
}

/**
 * Central Role-Based Portal Access Policy (Prompt 33).
 * Determines whether the verified active account may enter `/admin`, `/staff`, `/portal`, or `/platform-admin`,
 * plus route-level `/admin/<section>` permission checks without mutating active session state.
 */
export function authorizePortalAccess(
  portal: WorkspacePortalTarget,
  options?: {
    pathname?: string;
    propertyId?: EntityId;
  },
): TenantContextResult<{
  caller: VerifiedCallerContext;
  requiredPermission?: PermissionCode;
}> {
  const callerRes = resolveCallerContext();
  if (!callerRes.ok) return callerRes;
  const caller = callerRes.data;

  if (portal === "platform-admin") {
    const platRes = requirePlatformAdminAccess();
    if (!platRes.ok) return platRes;
    return {
      ok: true,
      data: {
        caller: platRes.data,
        requiredPermission: "platform.manage",
      },
    };
  }

  if (caller.isPlatformSuperAdmin || caller.role === "PLATFORM_SUPER_ADMIN") {
    return {
      ok: false,
      status: 403,
      message:
        "Platform Super Admin accounts are isolated from organization workspaces. Open /platform-admin or sign in with an organization account.",
    };
  }

  if (portal === "portal") {
    if (caller.role !== "RESIDENT" || !caller.residentId) {
      return {
        ok: false,
        status: 403,
        message: "This resource is strictly restricted to verified Resident Portal accounts.",
      };
    }
    const resCheck = requireResidentAccess({ propertyId: options?.propertyId });
    if (!resCheck.ok) return resCheck;
    return { ok: true, data: { caller: resCheck.data.caller } };
  }

  if (caller.role === "RESIDENT") {
    return {
      ok: false,
      status: 403,
      message:
        "Resident accounts may only access the Resident Portal (/portal). Sign in with a permitted organization account to continue.",
    };
  }

  if (caller.role === "GUEST" || !OWNER_OR_STAFF_ROLES.has(caller.role)) {
    return {
      ok: false,
      status: 403,
      message: `Role "${caller.role}" is not authorized to access organization portals.`,
    };
  }

  if (portal === "admin") {
    if (OPERATIONAL_STAFF_PORTAL_ROLES.has(caller.role)) {
      return {
        ok: false,
        status: 403,
        message: `Operational role "${caller.role}" does not have Owner/Admin ERP access. Use /staff or sign in with an owner or property manager account.`,
      };
    }
    if (!OWNER_ADMIN_PORTAL_ROLES.has(caller.role)) {
      return {
        ok: false,
        status: 403,
        message: `Role "${caller.role}" is not permitted to access Owner/Admin ERP.`,
      };
    }

    const hasAdminPermission = NON_PLATFORM_ORG_PERMISSIONS.some((perm) =>
      hasCallerPermission(caller, perm),
    );
    if (!hasAdminPermission) {
      return {
        ok: false,
        status: 403,
        message:
          "Active organization account does not hold any Owner/Admin ERP permissions.",
      };
    }

    if (
      (caller.role === "PROPERTY_MANAGER" ||
        caller.propertyScopeMode === "ASSIGNED_PROPERTIES") &&
      caller.assignedPropertyIds.length === 0
    ) {
      return {
        ok: false,
        status: 403,
        message:
          "Active account has no assigned properties in this organization.",
      };
    }

    const routeCheck = checkAdminRouteAuthorization(caller, options?.pathname);
    if (!routeCheck.ok) {
      return routeCheck;
    }

    if (options?.propertyId) {
      const propCheck = assertPropertyAccess(caller, options.propertyId);
      if (!propCheck.ok) return propCheck;
    }

    return {
      ok: true,
      data: { caller, requiredPermission: routeCheck.requiredPermission },
    };
  }

  // portal === "staff"
  if (OWNER_ADMIN_PORTAL_ROLES.has(caller.role)) {
    return {
      ok: false,
      status: 403,
      message:
        "Staff Portal (/staff) is restricted to operational staff accounts. Use /admin for organization administration or sign in with a staff demo account.",
    };
  }

  if (!OPERATIONAL_STAFF_PORTAL_ROLES.has(caller.role)) {
    return {
      ok: false,
      status: 403,
      message: `Role "${caller.role}" is not authorized for Staff Portal access.`,
    };
  }

  const hasOperationalPermission = NON_PLATFORM_ORG_PERMISSIONS.some((perm) =>
    hasCallerPermission(caller, perm),
  );
  if (!hasOperationalPermission) {
    return {
      ok: false,
      status: 403,
      message:
        "Active staff account holds zero operational permissions for Staff Portal access.",
    };
  }

  if (caller.assignedPropertyIds.length === 0) {
    return {
      ok: false,
      status: 403,
      message: "Active staff account has no assigned property scope.",
    };
  }

  const staffRouteCheck = checkStaffRouteAuthorization(caller, options?.pathname);
  if (!staffRouteCheck.ok) {
    return staffRouteCheck;
  }

  if (options?.propertyId) {
    const propCheck = assertPropertyAccess(caller, options.propertyId);
    if (!propCheck.ok) return propCheck;
  }

  return { ok: true, data: { caller, requiredPermission: staffRouteCheck.requiredPermission } };
}

export function toUserSessionDto(ctx: VerifiedCallerContext): UserSessionDto {
  return {
    userId: ctx.userId,
    orgId: ctx.orgId,
    orgSlug: ctx.orgSlug,
    orgName: ctx.orgName,
    orgStatus: ctx.orgStatus,
    membershipId: ctx.membershipId,
    propertyScopeMode: ctx.propertyScopeMode,
    isPlatformSuperAdmin: ctx.isPlatformSuperAdmin,
    displayName: ctx.displayName,
    email: ctx.email,
    role: ctx.role,
    permissions: [...ctx.permissions],
    assignedPropertyIds: [...ctx.assignedPropertyIds],
    activePropertyId: ctx.activePropertyId,
    residentId: ctx.residentId,
    residentReference: ctx.residentReference,
    avatarInitials: ctx.avatarInitials,
  };
}
