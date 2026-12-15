import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { emailSchema, indianPhoneSchema } from "@/lib/validations/common";
import { isValidCalendarIsoDate } from "@/lib/validations/public-search";
import { getAllowedStaffTransitions } from "@/lib/validations/staff";
import { MOCK_PROPERTIES } from "@/mock/data/seed";
import {
  hydrateRuntimeStore,
  persistRuntimeStaff,
  runtimeMasters,
  runtimeStaff,
} from "@/mock/repositories/booking-inventory-store";
import type { IStaffRepository } from "@/mock/repositories/interfaces";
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

const processedStaffMutations = new Map<string, OwnerStaffMemberDto>();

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

function getActiveStaffRoleMasters(): DynamicMasterOptionDto[] {
  return runtimeMasters.filter((m) => m.group === "STAFF_ROLE" && m.isActive).sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );
}

function generateStaffReference(propertyId: string): string {
  const existingNums = runtimeStaff
    .map((s) => {
      const match = s.staffReference.match(/STF-\d{4}-(\d+)/);
      return match ? Number(match[1]) : 1000;
    })
    .filter((n) => !Number.isNaN(n));

  let candidate = existingNums.length > 0 ? Math.max(...existingNums) + 1 : 1006;
  if (propertyId === "prop_saltlake_01" && candidate > 1999) {
    const slkNums = runtimeStaff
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

    const property = MOCK_PROPERTIES.find((p) => p.id === params.propertyId);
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
      (s) => s.propertyId === params.propertyId,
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
        roleOptions: getActiveStaffRoleMasters(),
      }),
      meta: {
        source: "mock",
        timestamp: new Date().toISOString(),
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

    const member = runtimeStaff.find(
      (s) => s.id === staffId && s.propertyId === propertyId,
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

    return buildSuccess(member, { propertyId });
  }

  async saveOwnerStaff(
    input: SaveOwnerStaffInput,
  ): Promise<ApiResponse<OwnerStaffMemberDto>> {
    hydrateRuntimeStore();

    if (input.idempotencyKey && processedStaffMutations.has(input.idempotencyKey)) {
      const cached = processedStaffMutations.get(input.idempotencyKey)!;
      return buildSuccess(cached, { idempotentReplay: true });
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

    const property = MOCK_PROPERTIES.find((p) => p.id === input.propertyId);
    if (!property) {
      fieldErrors.propertyId = ["Assigned property is invalid or does not exist."];
    }

    const roleMasters = getActiveStaffRoleMasters();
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

    // Duplicate mobile number prevention (excluding current staff record on Edit)
    const duplicatePhone = runtimeStaff.find(
      (s) => s.phone === phone && s.id !== input.id,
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

    const nowIso = new Date().toISOString();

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
        actorLabel: "Vikram Chatterjee (Owner)",
        action:
          requestedStatus !== previousStatus
            ? `Staff profile updated & status changed to ${requestedStatus}`
            : "Staff profile updated",
        fromStatus:
          requestedStatus !== previousStatus ? previousStatus : undefined,
        toStatus:
          requestedStatus !== previousStatus ? requestedStatus : undefined,
      });

      if (input.idempotencyKey) {
        processedStaffMutations.set(input.idempotencyKey, cloneData(existing));
      }
      persistRuntimeStaff();
      return buildSuccess(existing, { propertyId: property.id });
    }

    const initialStatus: OwnerStaffStatus = input.employmentStatus ?? "ACTIVE";
    const created: OwnerStaffMemberDto = {
      id: `stf_${Date.now().toString(36)}_${runtimeStaff.length + 1}`,
      staffReference: generateStaffReference(property.id),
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
    if (input.idempotencyKey) {
      processedStaffMutations.set(input.idempotencyKey, cloneData(created));
    }
    persistRuntimeStaff();

    return buildSuccess(created, { propertyId: property.id });
  }

  async transitionStaffStatus(
    input: TransitionStaffStatusInput,
  ): Promise<ApiResponse<OwnerStaffMemberDto>> {
    hydrateRuntimeStore();

    if (input.idempotencyKey && processedStaffMutations.has(input.idempotencyKey)) {
      const cached = processedStaffMutations.get(input.idempotencyKey)!;
      return buildSuccess(cached, { idempotentReplay: true });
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

    const nowIso = new Date().toISOString();
    const actionLabels: Record<OwnerStaffStatus, string> = {
      ACTIVE:
        currentStatus === "ON_LEAVE"
          ? "Returned to Active duty"
          : "Re-activated staff member",
      ON_LEAVE: "Marked On Leave",
      INACTIVE: "Marked Inactive",
    };

    staff.employmentStatus = input.targetStatus;
    staff.updatedAtIso = nowIso;
    staff.activityLog.push({
      id: `stf_act_${Date.now().toString(36)}_${staff.activityLog.length + 1}`,
      timestampIso: nowIso,
      actorLabel: "Vikram Chatterjee (Owner)",
      action: actionLabels[input.targetStatus],
      fromStatus: currentStatus,
      toStatus: input.targetStatus,
      note: input.note?.trim() || undefined,
    });

    if (input.idempotencyKey) {
      processedStaffMutations.set(input.idempotencyKey, cloneData(staff));
    }
    persistRuntimeStaff();

    return buildSuccess(staff, { propertyId: staff.propertyId });
  }
}
