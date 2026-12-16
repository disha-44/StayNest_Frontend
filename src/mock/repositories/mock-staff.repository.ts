import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { emailSchema, indianPhoneSchema } from "@/lib/validations/common";
import { isValidCalendarIsoDate } from "@/lib/validations/public-search";
import { getAllowedStaffTransitions } from "@/lib/validations/staff";
import {
  hydrateRuntimeStore,
  persistRuntimeStaff,
  runtimeStaff,
} from "@/mock/repositories/booking-inventory-store";
import type { IStaffRepository } from "@/mock/repositories/interfaces";
import {
  executeWithStoreRollback,
  listOrgScopedMasters,
  snapshotArrayStore,
  TenantIdempotencyCache,
} from "@/mock/repositories/repository-utils";
import {
  assertPropertyAccess,
  assertSameOrg,
  requireOwnerOrStaffAccess,
} from "@/mock/repositories/tenant-context";
import type { ApiResponse } from "@/types/api";
import type {
  DynamicMasterOptionDto,
  OwnerStaffListResultDto,
  OwnerStaffMemberDto,
  OwnerStaffQueryParams,
  OwnerStaffRoleCode,
  OwnerStaffStatus,
  SaveOwnerStaffInput,
  TransitionStaffStatusInput,
} from "@/types/entities";

const staffMutationsCache = new TenantIdempotencyCache<OwnerStaffMemberDto>();

function cloneData<T>(value: T): T {
  return structuredClone(value);
}

function buildSuccess<T>(
  data: T,
  extraMeta?: Record<string, unknown>,
): ApiResponse<T> {
  return {
    success: true,
    data: cloneData(data),
    meta: {
      source: "mock",
      timestamp: new Date().toISOString(),
      ...extraMeta,
    },
    requestId: generateRequestId("STF"),
  };
}

function getActiveStaffRoleMasters(orgId: string): DynamicMasterOptionDto[] {
  return listOrgScopedMasters(orgId, "STAFF_ROLE", true);
}

function generateStaffReference(orgId: string, propertyId: string): string {
  const orgStaff = runtimeStaff.filter((s) => s.orgId === orgId);
  const existingNums = orgStaff
    .map((s) => {
      const match = s.staffReference.match(/STF-\d{4}-(\d+)/);
      return match ? Number(match[1]) : 1000;
    })
    .filter((n) => !Number.isNaN(n));

  let candidate = existingNums.length > 0 ? Math.max(...existingNums) + 1 : 1006;
  if (propertyId === "prop_saltlake_01" && candidate > 1999) {
    const slkNums = orgStaff
      .filter((s) => s.propertyId === "prop_saltlake_01")
      .map((s) => {
        const match = s.staffReference.match(/STF-\d{4}-(\d+)/);
        return match ? Number(match[1]) : 1000;
      })
      .filter((n) => !Number.isNaN(n));
    candidate = slkNums.length > 0 ? Math.max(...slkNums) + 1 : 1006;
  }

  let ref = `STF-2026-${candidate}`;
  while (runtimeStaff.some((s) => s.staffReference === ref)) {
    candidate += 1;
    ref = `STF-2026-${candidate}`;
  }
  return ref;
}

export class MockStaffRepository implements IStaffRepository {
  async listOwnerStaff(
    params: OwnerStaffQueryParams,
  ): Promise<ApiResponse<OwnerStaffListResultDto>> {
    hydrateRuntimeStore();
    const auth = requireOwnerOrStaffAccess({
      propertyId: params.propertyId,
      requiredPermission: "staff.manage",
    });
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, {
          message: auth.message,
        }),
        requestId: generateRequestId("STF"),
      };
    }

    const { caller, property } = auth.data;
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: `Property "${params.propertyId}" was not found.`,
        }),
        requestId: generateRequestId("STF"),
      };
    }

    const scopedStaff = runtimeStaff.filter(
      (s) => s.propertyId === property.id && s.orgId === caller.orgId,
    );

    const summary = {
      property,
      totalStaff: scopedStaff.length,
      activeCount: scopedStaff.filter((s) => s.employmentStatus === "ACTIVE")
        .length,
      onLeaveCount: scopedStaff.filter((s) => s.employmentStatus === "ON_LEAVE")
        .length,
      inactiveCount: scopedStaff.filter((s) => s.employmentStatus === "INACTIVE")
        .length,
    };

    let filtered = [...scopedStaff];

    const search = params.search?.trim().toLowerCase();
    if (search) {
      filtered = filtered.filter(
        (s) =>
          s.fullName.toLowerCase().includes(search) ||
          s.staffReference.toLowerCase().includes(search) ||
          s.phone.toLowerCase().includes(search) ||
          s.jobTitle.toLowerCase().includes(search),
      );
    }

    if (params.employmentStatus && params.employmentStatus !== "ALL") {
      filtered = filtered.filter(
        (s) => s.employmentStatus === params.employmentStatus,
      );
    }

    if (params.roleCode && params.roleCode !== "ALL") {
      filtered = filtered.filter((s) => s.roleCode === params.roleCode);
    }

    const sort = params.sort ?? "name_asc";
    filtered.sort((a, b) => {
      if (sort === "name_desc") return b.fullName.localeCompare(a.fullName);
      if (sort === "joining_desc") return b.joiningDate.localeCompare(a.joiningDate);
      if (sort === "joining_asc") return a.joiningDate.localeCompare(b.joiningDate);
      if (sort === "updated_desc") return b.updatedAtIso.localeCompare(a.updatedAtIso);
      return a.fullName.localeCompare(b.fullName);
    });

    const pageSize = Math.max(1, Math.min(24, params.pageSize ?? 4));
    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const currentPage = Math.max(1, Math.min(totalPages, params.page ?? 1));
    const startIdx = (currentPage - 1) * pageSize;
    const paginated = filtered.slice(startIdx, startIdx + pageSize);

    return {
      success: true,
      data: cloneData({
        items: paginated,
        summary,
        roleOptions: getActiveStaffRoleMasters(caller.orgId),
      }),
      meta: {
        source: "mock",
        timestamp: new Date().toISOString(),
        orgId: caller.orgId,
        propertyId: property.id,
        pagination: {
          page: currentPage,
          pageSize,
          totalItems,
          totalPages,
          hasNextPage: currentPage < totalPages,
          hasPrevPage: currentPage > 1,
        },
      },
      requestId: generateRequestId("STF"),
    };
  }

  async getOwnerStaffById(
    propertyId: string,
    staffId: string,
  ): Promise<ApiResponse<OwnerStaffMemberDto>> {
    hydrateRuntimeStore();
    const auth = requireOwnerOrStaffAccess({
      propertyId,
      requiredPermission: "staff.manage",
    });
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, {
          message: auth.message,
        }),
        requestId: generateRequestId("STF"),
      };
    }

    const { caller } = auth.data;
    const member = runtimeStaff.find(
      (s) => s.id === staffId && s.propertyId === propertyId && s.orgId === caller.orgId,
    );
    if (!member) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: `Staff member "${staffId}" was not found for this property.`,
        }),
        requestId: generateRequestId("STF"),
      };
    }

    return buildSuccess(member, { orgId: caller.orgId, propertyId });
  }

  async saveOwnerStaff(
    input: SaveOwnerStaffInput,
  ): Promise<ApiResponse<OwnerStaffMemberDto>> {
    hydrateRuntimeStore();
    const auth = requireOwnerOrStaffAccess({
      requiredPermission: "staff.manage",
    });
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, {
          message: auth.message,
        }),
        requestId: generateRequestId("STF"),
      };
    }

    const { caller } = auth.data;
    const propCheck = assertPropertyAccess(caller, input.propertyId);
    if (!propCheck.ok && propCheck.status === 403) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: propCheck.message,
        }),
        requestId: generateRequestId("STF"),
      };
    }
    const property = propCheck.ok ? propCheck.data : undefined;

    const opName = input.id ? "saveOwnerStaff:edit" : "saveOwnerStaff:create";
    const cached = staffMutationsCache.get(
      caller,
      opName,
      input.propertyId,
      input.idempotencyKey,
    );
    if (cached) {
      return buildSuccess(cached, {
        orgId: caller.orgId,
        idempotentReplay: true,
      });
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated staff save error. Your entered form fields have been preserved — please retry.",
        }),
        requestId: generateRequestId("STF"),
      };
    }

    const fieldErrors: Record<string, string[]> = {};
    const fullName = input.fullName.trim();
    const phone = input.phone.trim();
    const email = input.email?.trim() || undefined;
    const jobTitle = input.jobTitle.trim();
    const joiningDate = input.joiningDate.trim();
    const responsibilities = input.responsibilities?.trim() || undefined;

    if (!property) {
      fieldErrors.propertyId = ["Assigned property is invalid or does not exist."];
    }

    const roleMasters = getActiveStaffRoleMasters(caller.orgId);
    const matchedRole = roleMasters.find((r) => r.code === input.roleCode);
    if (!matchedRole) {
      fieldErrors.roleCode = ["Select a valid configured staff role."];
    }

    if (fullName.length < 2) {
      fieldErrors.fullName = ["Full name is required (at least 2 characters)."];
    }
    if (!indianPhoneSchema.safeParse(phone).success) {
      fieldErrors.phone = ["Enter a valid 10-digit Indian mobile number."];
    }
    if (email && !emailSchema.safeParse(email).success) {
      fieldErrors.email = ["Enter a valid email address."];
    }
    if (jobTitle.length < 2) {
      fieldErrors.jobTitle = ["Job title is required (at least 2 characters)."];
    }
    if (!isValidCalendarIsoDate(joiningDate)) {
      fieldErrors.joiningDate = ["Enter a valid calendar joining date (YYYY-MM-DD)."];
    }

    if (Object.keys(fieldErrors).length > 0 || !property || !matchedRole) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: !property
            ? `Assigned property "${input.propertyId}" was not found.`
            : "Please correct the highlighted staff form fields.",
          fieldErrors,
        }),
        requestId: generateRequestId("STF"),
      };
    }

    // Verify record ownership BEFORE tenant-scoped duplicate checks when editing
    if (input.id) {
      const existing = runtimeStaff.find((s) => s.id === input.id);
      if (!existing) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message: `Staff member "${input.id}" was not found.`,
          }),
          requestId: generateRequestId("STF"),
        };
      }

      const orgCheck = assertSameOrg(caller, existing.orgId, "staff member");
      if (!orgCheck.ok) {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message: orgCheck.message,
          }),
          requestId: generateRequestId("STF"),
        };
      }

      const existingPropCheck = assertPropertyAccess(caller, existing.propertyId);
      if (!existingPropCheck.ok) {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message: existingPropCheck.message,
          }),
          requestId: generateRequestId("STF"),
        };
      }

      if (existing.propertyId !== property.id) {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message: "Staff record does not belong to the selected property.",
          }),
          requestId: generateRequestId("STF"),
        };
      }
    }

    // Tenant-scoped duplicate mobile number prevention (never checks or leaks foreign orgs)
    const duplicatePhone = runtimeStaff.find(
      (s) => s.orgId === caller.orgId && s.phone === phone && s.id !== input.id,
    );
    if (duplicatePhone) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Mobile number ${phone} is already registered to staff ${duplicatePhone.staffReference} (${duplicatePhone.fullName}).`,
          fieldErrors: {
            phone: [
              `Mobile number is already assigned to ${duplicatePhone.fullName} (${duplicatePhone.staffReference}).`,
            ],
          },
        }),
        requestId: generateRequestId("STF"),
      };
    }

    if (input.id) {
      const existing = runtimeStaff.find(
        (s) =>
          s.id === input.id &&
          s.orgId === caller.orgId &&
          s.propertyId === property.id,
      );
      if (!existing) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message: `Staff member "${input.id}" was not found.`,
          }),
          requestId: generateRequestId("STF"),
        };
      }

      const previousStatus = existing.employmentStatus;
      const requestedStatus = input.employmentStatus ?? previousStatus;

      if (
        requestedStatus !== previousStatus &&
        !getAllowedStaffTransitions(previousStatus).includes(requestedStatus)
      ) {
        return {
          success: false,
          error: createApiErrorDetail(409, {
            message: `Cannot change employment status from ${previousStatus} to ${requestedStatus}.`,
          }),
          requestId: generateRequestId("STF"),
        };
      }

      try {
        const saved = executeWithStoreRollback(
          [snapshotArrayStore(runtimeStaff)],
          () => {
            const nowIso = new Date().toISOString();
            existing.propertyId = property.id;
            existing.propertyName = property.name;
            existing.propertyCode = property.code;
            existing.fullName = fullName;
            existing.phone = phone;
            existing.email = email;
            existing.roleCode = matchedRole.code as OwnerStaffRoleCode;
            existing.roleLabel = matchedRole.label;
            existing.jobTitle = jobTitle;
            existing.responsibilities = responsibilities;
            existing.joiningDate = joiningDate;
            existing.employmentStatus = requestedStatus;
            existing.updatedAtIso = nowIso;
            existing.activityLog.push({
              id: `stf_act_${Date.now().toString(36)}_${existing.activityLog.length + 1}`,
              timestampIso: nowIso,
              actorLabel: caller.actorLabel,
              action:
                requestedStatus !== previousStatus
                  ? `Staff profile updated & status changed to ${requestedStatus}`
                  : "Staff profile updated",
              fromStatus:
                requestedStatus !== previousStatus ? previousStatus : undefined,
              toStatus:
                requestedStatus !== previousStatus ? requestedStatus : undefined,
            });
            persistRuntimeStaff();
            return cloneData(existing);
          },
        );

        staffMutationsCache.set(
          caller,
          opName,
          property.id,
          input.idempotencyKey,
          saved,
        );
        return buildSuccess(saved, {
          orgId: caller.orgId,
          propertyId: property.id,
        });
      } catch {
        return {
          success: false,
          error: createApiErrorDetail(500, {
            message:
              "Unable to persist staff update; changes were rolled back cleanly.",
          }),
          requestId: generateRequestId("STF"),
        };
      }
    }

    try {
      const saved = executeWithStoreRollback(
        [snapshotArrayStore(runtimeStaff)],
        () => {
          const nowIso = new Date().toISOString();
          const initialStatus: OwnerStaffStatus = input.employmentStatus ?? "ACTIVE";
          const created: OwnerStaffMemberDto = {
            id: `stf_${Date.now().toString(36)}_${runtimeStaff.length + 1}`,
            staffReference: generateStaffReference(caller.orgId, property.id),
            orgId: caller.orgId,
            propertyId: property.id,
            propertyName: property.name,
            propertyCode: property.code,
            fullName,
            phone,
            email,
            roleCode: matchedRole.code as OwnerStaffRoleCode,
            roleLabel: matchedRole.label,
            jobTitle,
            responsibilities,
            joiningDate,
            employmentStatus: initialStatus,
            activityLog: [],
            createdAtIso: nowIso,
            updatedAtIso: nowIso,
            isDemoMock: true,
          };

          runtimeStaff.unshift(created);
          persistRuntimeStaff();
          return cloneData(created);
        },
      );

      staffMutationsCache.set(
        caller,
        opName,
        property.id,
        input.idempotencyKey,
        saved,
      );
      return buildSuccess(saved, {
        orgId: caller.orgId,
        propertyId: property.id,
      });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to persist new staff record; changes were rolled back cleanly.",
        }),
        requestId: generateRequestId("STF"),
      };
    }
  }

  async transitionStaffStatus(
    input: TransitionStaffStatusInput,
  ): Promise<ApiResponse<OwnerStaffMemberDto>> {
    hydrateRuntimeStore();
    const auth = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "staff.manage",
    });
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, {
          message: auth.message,
        }),
        requestId: generateRequestId("STF"),
      };
    }

    const { caller } = auth.data;
    const cached = staffMutationsCache.get(
      caller,
      "transitionStaffStatus",
      input.propertyId,
      input.idempotencyKey,
    );
    if (cached) {
      return buildSuccess(cached, {
        orgId: caller.orgId,
        idempotentReplay: true,
      });
    }

    const staff = runtimeStaff.find(
      (s) => s.id === input.staffId && s.propertyId === input.propertyId,
    );
    if (!staff) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: `Staff member "${input.staffId}" was not found for this property.`,
        }),
        requestId: generateRequestId("STF"),
      };
    }

    const orgCheck = assertSameOrg(caller, staff.orgId, "staff member");
    if (!orgCheck.ok) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: orgCheck.message,
        }),
        requestId: generateRequestId("STF"),
      };
    }

    const currentStatus = staff.employmentStatus;
    const allowed = getAllowedStaffTransitions(currentStatus);
    if (!allowed.includes(input.targetStatus)) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Invalid status change from ${currentStatus} to ${input.targetStatus}. Allowed targets: ${allowed.join(", ") || "None"}.`,
        }),
        requestId: generateRequestId("STF"),
      };
    }

    const actionLabels: Record<OwnerStaffStatus, string> = {
      ACTIVE:
        currentStatus === "ON_LEAVE"
          ? "Returned to Active duty"
          : "Re-activated staff member",
      ON_LEAVE: "Marked On Leave",
      INACTIVE: "Marked Inactive",
    };

    try {
      const saved = executeWithStoreRollback(
        [snapshotArrayStore(runtimeStaff)],
        () => {
          const nowIso = new Date().toISOString();
          staff.employmentStatus = input.targetStatus;
          staff.updatedAtIso = nowIso;
          staff.activityLog.push({
            id: `stf_act_${Date.now().toString(36)}_${staff.activityLog.length + 1}`,
            timestampIso: nowIso,
            actorLabel: caller.actorLabel,
            action: actionLabels[input.targetStatus],
            fromStatus: currentStatus,
            toStatus: input.targetStatus,
            note: input.note?.trim() || undefined,
          });
          persistRuntimeStaff();
          return cloneData(staff);
        },
      );

      staffMutationsCache.set(
        caller,
        "transitionStaffStatus",
        staff.propertyId,
        input.idempotencyKey,
        saved,
      );
      return buildSuccess(saved, {
        orgId: caller.orgId,
        propertyId: staff.propertyId,
      });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to persist staff transition; changes were rolled back cleanly.",
        }),
        requestId: generateRequestId("STF"),
      };
    }
  }
}
