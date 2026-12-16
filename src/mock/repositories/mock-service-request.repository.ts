import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import {
  getTodayIsoDate,
  isValidCalendarIsoDate,
} from "@/lib/validations/public-search";
import {
  getAllowedServiceRequestTransitions,
  isServiceRequestAssignable,
  isServiceRequestUnresolved,
  SERVICE_REQUEST_PRIORITIES,
} from "@/lib/validations/service-request";
import { MOCK_PROPERTIES } from "@/mock/data/seed";
import {
  hydrateRuntimeStore,
  persistRuntimeServiceRequests,
  runtimeMasters,
  runtimeResidents,
  runtimeRooms,
  runtimeServiceRequests,
  runtimeStaff,
} from "@/mock/repositories/booking-inventory-store";
import type { IServiceRequestRepository } from "@/mock/repositories/interfaces";
import type { ApiResponse } from "@/types/api";
import type {
  AddServiceRequestWorkNoteInput,
  AssignServiceRequestStaffInput,
  CreateOwnerServiceRequestInput,
  DynamicMasterOptionDto,
  OwnerServiceRequestDto,
  OwnerServiceRequestListResultDto,
  OwnerServiceRequestQueryParams,
  ServiceRequestActivityEntryDto,
  ServiceRequestPriority,
  ServiceRequestResidentOptionDto,
  ServiceRequestRoomOptionDto,
  ServiceRequestStaffOptionDto,
  TransitionServiceRequestStatusInput,
  UpdateServiceRequestPriorityInput,
} from "@/types/entities";

const processedCreateMutations = new Map<string, OwnerServiceRequestDto>();
const processedActionMutations = new Map<string, OwnerServiceRequestDto>();

const OWNER_ACTOR_LABEL = "Vikram Chatterjee (Owner)";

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
    requestId: generateRequestId("SRV"),
  };
}

function getActiveServiceCategories(
  orgId = "org_sunrise_01",
): DynamicMasterOptionDto[] {
  return runtimeMasters.filter(
    (m) => m.orgId === orgId && m.group === "SERVICE_CATEGORY" && m.isActive,
  ).sort((a, b) => a.sortOrder - b.sortOrder);
}

function computeIsOverdue(
  req: Pick<OwnerServiceRequestDto, "status" | "targetResolutionDate">,
  todayIso: string,
): boolean {
  if (!isServiceRequestUnresolved(req.status)) return false;
  if (!req.targetResolutionDate) return false;
  if (!isValidCalendarIsoDate(req.targetResolutionDate)) return false;
  return req.targetResolutionDate < todayIso;
}

function refreshComputedOverdue(
  req: OwnerServiceRequestDto,
  todayIso: string,
): OwnerServiceRequestDto {
  req.isOverdue = computeIsOverdue(req, todayIso);
  return req;
}

function getPriorityWeight(priority: ServiceRequestPriority): number {
  return (
    SERVICE_REQUEST_PRIORITIES.find((p) => p.code === priority)?.weight ?? 0
  );
}

function generateServiceRequestReference(): string {
  const nums = runtimeServiceRequests
    .map((r) => {
      const m = r.requestReference.match(/SR-\d{4}-(\d+)/);
      return m ? Number(m[1]) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  let candidate = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  let ref = `SR-2026-${String(candidate).padStart(4, "0")}`;
  while (runtimeServiceRequests.some((r) => r.requestReference === ref)) {
    candidate += 1;
    ref = `SR-2026-${String(candidate).padStart(4, "0")}`;
  }
  return ref;
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function buildResidentOptions(
  propertyId: string,
): ServiceRequestResidentOptionDto[] {
  // Privacy: strictly expose operational reference + name + room assignment; never phone/email/KYC/emergency contact.
  return runtimeResidents
    .filter(
      (res) =>
        res.propertyId === propertyId &&
        res.residentStatus !== "CANCELLED" &&
        res.residentStatus !== "INACTIVE" &&
        res.residentStatus !== "MOVED_OUT",
    )
    .sort((a, b) => a.residentReference.localeCompare(b.residentReference))
    .map((res) => ({
      id: res.id,
      residentReference: res.residentReference,
      fullName: res.fullName,
      assignedRoomId: res.assignedRoomId,
      assignedRoomNo: res.assignedRoomNo,
      residentStatus: res.residentStatus,
    }));
}

function buildRoomOptions(propertyId: string): ServiceRequestRoomOptionDto[] {
  return runtimeRooms
    .filter((room) => room.propertyId === propertyId)
    .sort((a, b) => a.roomNo.localeCompare(b.roomNo))
    .map((room) => ({
      id: room.id,
      roomNo: room.roomNo,
      floorLabel: room.floorLabel,
    }));
}

function buildStaffOptions(
  propertyId: string,
  onlyActive: boolean,
): ServiceRequestStaffOptionDto[] {
  return runtimeStaff
    .filter(
      (stf) =>
        stf.propertyId === propertyId &&
        (!onlyActive || stf.employmentStatus === "ACTIVE"),
    )
    .sort((a, b) => a.fullName.localeCompare(b.fullName))
    .map((stf) => ({
      id: stf.id,
      staffReference: stf.staffReference,
      fullName: stf.fullName,
      roleLabel: stf.roleLabel,
      jobTitle: stf.jobTitle,
    }));
}

function paginate<T>(items: T[], page = 1, pageSize = 4) {
  const safeSize = Math.max(1, Math.min(50, pageSize));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, page));
  const start = (safePage - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    pagination: {
      page: safePage,
      pageSize: safeSize,
      totalItems,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    },
  };
}

export class MockServiceRequestRepository implements IServiceRequestRepository {
  async listOwnerServiceRequests(
    params: OwnerServiceRequestQueryParams,
  ): Promise<ApiResponse<OwnerServiceRequestListResultDto>> {
    hydrateRuntimeStore();
    const property = MOCK_PROPERTIES.find((p) => p.id === params.propertyId);
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Selected property could not be found.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const todayIso = getTodayIsoDate();
    const propertyRequests = runtimeServiceRequests
      .filter((r) => r.propertyId === property.id)
      .map((r) => refreshComputedOverdue(cloneData(r), todayIso));

    const summary = {
      property: cloneData(property),
      totalRequests: propertyRequests.length,
      newCount: propertyRequests.filter((r) => r.status === "NEW").length,
      inProgressCount: propertyRequests.filter(
        (r) => r.status === "IN_PROGRESS",
      ).length,
      onHoldCount: propertyRequests.filter((r) => r.status === "ON_HOLD").length,
      resolvedCount: propertyRequests.filter((r) => r.status === "RESOLVED")
        .length,
      highUrgentCount: propertyRequests.filter(
        (r) =>
          isServiceRequestUnresolved(r.status) &&
          (r.priority === "HIGH" || r.priority === "URGENT"),
      ).length,
      overdueCount: propertyRequests.filter((r) => r.isOverdue).length,
    };

    let filtered = propertyRequests;

    if (params.search?.trim()) {
      const q = params.search.trim().toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.requestReference.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.categoryLabel.toLowerCase().includes(q) ||
          (r.residentName?.toLowerCase().includes(q) ?? false) ||
          (r.residentReference?.toLowerCase().includes(q) ?? false) ||
          (r.roomNo?.toLowerCase().includes(q) ?? false) ||
          (r.assignedStaffName?.toLowerCase().includes(q) ?? false),
      );
    }

    if (params.status && params.status !== "ALL") {
      filtered = filtered.filter((r) => r.status === params.status);
    }

    if (params.priority && params.priority !== "ALL") {
      filtered = filtered.filter((r) => r.priority === params.priority);
    }

    if (params.categoryCode && params.categoryCode !== "ALL") {
      filtered = filtered.filter((r) => r.categoryCode === params.categoryCode);
    }

    if (params.assignedStaffId && params.assignedStaffId !== "ALL") {
      if (params.assignedStaffId === "UNASSIGNED") {
        filtered = filtered.filter((r) => !r.assignedStaffId);
      } else {
        filtered = filtered.filter(
          (r) => r.assignedStaffId === params.assignedStaffId,
        );
      }
    }

    if (
      params.reportedDateFrom &&
      isValidCalendarIsoDate(params.reportedDateFrom)
    ) {
      const fromDate = params.reportedDateFrom;
      filtered = filtered.filter((r) => r.reportedDate >= fromDate);
    }

    if (params.reportedDateTo && isValidCalendarIsoDate(params.reportedDateTo)) {
      const toDate = params.reportedDateTo;
      filtered = filtered.filter((r) => r.reportedDate <= toDate);
    }

    const sort = params.sort ?? "reported_desc";
    filtered.sort((a, b) => {
      if (sort === "reported_asc") {
        return a.reportedAtIso.localeCompare(b.reportedAtIso);
      }
      if (sort === "priority_desc") {
        const diff =
          getPriorityWeight(b.priority) - getPriorityWeight(a.priority);
        if (diff !== 0) return diff;
        return b.reportedAtIso.localeCompare(a.reportedAtIso);
      }
      if (sort === "target_asc") {
        const aTarget = a.targetResolutionDate;
        const bTarget = b.targetResolutionDate;
        if (aTarget && bTarget) {
          const cmp = aTarget.localeCompare(bTarget);
          if (cmp !== 0) return cmp;
        } else if (aTarget && !bTarget) {
          return -1;
        } else if (!aTarget && bTarget) {
          return 1;
        }
        return b.reportedAtIso.localeCompare(a.reportedAtIso);
      }
      if (sort === "updated_desc") {
        return b.updatedAtIso.localeCompare(a.updatedAtIso);
      }
      return b.reportedAtIso.localeCompare(a.reportedAtIso);
    });

    const pageResult = paginate(
      filtered,
      params.page ?? 1,
      params.pageSize ?? 4,
    );

    return buildSuccess(
      {
        items: pageResult.items,
        summary,
        categoryOptions: getActiveServiceCategories(),
        residentOptions: buildResidentOptions(property.id),
        roomOptions: buildRoomOptions(property.id),
        eligibleStaffOptions: buildStaffOptions(property.id, true),
        filterStaffOptions: buildStaffOptions(property.id, false),
      },
      {
        propertyId: property.id,
        pagination: pageResult.pagination,
      },
    );
  }

  async getOwnerServiceRequestById(
    propertyId: string,
    requestId: string,
  ): Promise<ApiResponse<OwnerServiceRequestDto>> {
    hydrateRuntimeStore();
    const record = runtimeServiceRequests.find(
      (r) => r.id === requestId && r.propertyId === propertyId,
    );
    if (!record) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Service request could not be found in the selected property.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    return buildSuccess(
      refreshComputedOverdue(cloneData(record), getTodayIsoDate()),
      { propertyId },
    );
  }

  async createOwnerServiceRequest(
    input: CreateOwnerServiceRequestInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>> {
    hydrateRuntimeStore();

    if (
      input.idempotencyKey &&
      processedCreateMutations.has(input.idempotencyKey)
    ) {
      return buildSuccess(
        processedCreateMutations.get(input.idempotencyKey)!,
        { propertyId: input.propertyId, idempotentReplay: true },
      );
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated server error while saving the service request. Your form details were preserved—please retry.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const property = MOCK_PROPERTIES.find((p) => p.id === input.propertyId);
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Selected property could not be found.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const title = input.title.trim();
    const description = input.description.trim();
    if (!title || !description) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Request title and description are required.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const categoryMaster = getActiveServiceCategories().find(
      (c) => c.code === input.categoryCode,
    );
    if (!categoryMaster) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Selected service category is invalid or inactive.",
          fieldErrors: {
            categoryCode: ["Select a valid service category."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const todayIso = getTodayIsoDate();
    const targetResolutionDate = input.targetResolutionDate?.trim() || undefined;
    if (targetResolutionDate) {
      if (
        !isValidCalendarIsoDate(targetResolutionDate) ||
        targetResolutionDate < todayIso
      ) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message:
              "Target resolution date must be today or a future calendar date.",
            fieldErrors: {
              targetResolutionDate: [
                "Target resolution date cannot be earlier than today.",
              ],
            },
          }),
          requestId: generateRequestId("ERR"),
        };
      }
    }

    let linkedResident: (typeof runtimeResidents)[number] | undefined;
    if (input.residentId?.trim()) {
      linkedResident = runtimeResidents.find(
        (res) =>
          res.id === input.residentId!.trim() && res.propertyId === property.id,
      );
      if (!linkedResident) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message:
              "Selected resident does not belong to the active property.",
            fieldErrors: {
              residentId: [
                "Select a resident from the currently active property.",
              ],
            },
          }),
          requestId: generateRequestId("ERR"),
        };
      }
    }

    let linkedRoom: (typeof runtimeRooms)[number] | undefined;
    if (input.roomId?.trim()) {
      linkedRoom = runtimeRooms.find(
        (room) =>
          room.id === input.roomId!.trim() && room.propertyId === property.id,
      );
      if (!linkedRoom) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message: "Selected room does not belong to the active property.",
            fieldErrors: {
              roomId: ["Select a room from the currently active property."],
            },
          }),
          requestId: generateRequestId("ERR"),
        };
      }
    }

    if (
      linkedResident?.assignedRoomId &&
      linkedRoom &&
      linkedResident.assignedRoomId !== linkedRoom.id
    ) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `Selected room (${linkedRoom.roomNo}) does not match ${linkedResident.fullName}'s assigned room (${linkedResident.assignedRoomNo ?? linkedResident.assignedRoomId}).`,
          fieldErrors: {
            roomId: [
              `Must match the resident's assigned room (${linkedResident.assignedRoomNo ?? linkedResident.assignedRoomId}).`,
            ],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    // Auto-inherit resident's assigned room when resident is selected without explicit room override.
    if (!linkedRoom && linkedResident?.assignedRoomId) {
      linkedRoom = runtimeRooms.find(
        (room) =>
          room.id === linkedResident!.assignedRoomId &&
          room.propertyId === property.id,
      );
    }

    let assignedStaff: (typeof runtimeStaff)[number] | undefined;
    if (input.assignedStaffId?.trim()) {
      assignedStaff = runtimeStaff.find(
        (stf) =>
          stf.id === input.assignedStaffId!.trim() &&
          stf.propertyId === property.id,
      );
      if (!assignedStaff) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message:
              "Assigned staff member does not belong to the active property.",
            fieldErrors: {
              assignedStaffId: [
                "Select an active staff member from the active property.",
              ],
            },
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      if (assignedStaff.employmentStatus !== "ACTIVE") {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message: `${assignedStaff.fullName} is currently ${assignedStaff.employmentStatus} and cannot be assigned to a service request.`,
            fieldErrors: {
              assignedStaffId: [
                "Only ACTIVE staff members in this property can be assigned.",
              ],
            },
          }),
          requestId: generateRequestId("ERR"),
        };
      }
    }

    const nowIso = new Date().toISOString();
    const requestId = generateId("sr");
    const requestReference = generateServiceRequestReference();
    const initialStatus = assignedStaff ? "ASSIGNED" : "NEW";

    const createdEntry: ServiceRequestActivityEntryDto = {
      id: generateId("sr_act"),
      requestId,
      entryType: "CREATED",
      action: assignedStaff
        ? "Service request logged & assigned"
        : "Service request logged",
      toStatus: initialStatus,
      assignedStaffId: assignedStaff?.id,
      assignedStaffReference: assignedStaff?.staffReference,
      assignedStaffName: assignedStaff?.fullName,
      timestampIso: nowIso,
      actorLabel: OWNER_ACTOR_LABEL,
    };

    const created: OwnerServiceRequestDto = {
      id: requestId,
      requestReference,
      orgId: property.orgId,
      propertyId: property.id,
      propertyName: property.name,
      propertyCode: property.code,
      title,
      description,
      categoryCode: categoryMaster.code,
      categoryLabel: categoryMaster.label,
      priority: input.priority,
      status: initialStatus,
      residentId: linkedResident?.id,
      residentReference: linkedResident?.residentReference,
      residentName: linkedResident?.fullName,
      roomId: linkedRoom?.id ?? linkedResident?.assignedRoomId,
      roomNo: linkedRoom?.roomNo ?? linkedResident?.assignedRoomNo,
      assignedStaffId: assignedStaff?.id,
      assignedStaffReference: assignedStaff?.staffReference,
      assignedStaffName: assignedStaff?.fullName,
      assignedStaffRoleLabel: assignedStaff?.roleLabel,
      reportedDate: todayIso,
      reportedAtIso: nowIso,
      targetResolutionDate,
      isOverdue: false,
      createdBy: OWNER_ACTOR_LABEL,
      updatedBy: OWNER_ACTOR_LABEL,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      activityLog: [createdEntry],
      isDemoMock: true,
    };

    refreshComputedOverdue(created, todayIso);
    runtimeServiceRequests.unshift(created);
    persistRuntimeServiceRequests();

    if (input.idempotencyKey) {
      processedCreateMutations.set(input.idempotencyKey, cloneData(created));
    }

    return buildSuccess(created, { propertyId: property.id });
  }

  async assignStaff(
    input: AssignServiceRequestStaffInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>> {
    hydrateRuntimeStore();

    if (
      input.idempotencyKey &&
      processedActionMutations.has(input.idempotencyKey)
    ) {
      return buildSuccess(
        processedActionMutations.get(input.idempotencyKey)!,
        { propertyId: input.propertyId, idempotentReplay: true },
      );
    }

    const record = runtimeServiceRequests.find(
      (r) => r.id === input.requestId && r.propertyId === input.propertyId,
    );
    if (!record) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Service request could not be found in the selected property.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (!isServiceRequestAssignable(record.status)) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Staff cannot be assigned or reassigned while a request is ${record.status}.`,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const staff = runtimeStaff.find(
      (s) => s.id === input.staffId && s.propertyId === input.propertyId,
    );
    if (!staff) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Selected staff member does not belong to the active property.",
          fieldErrors: {
            staffId: ["Select a staff member belonging to the active property."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (staff.employmentStatus !== "ACTIVE") {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `${staff.fullName} has employment status ${staff.employmentStatus} and cannot be assigned.`,
          fieldErrors: {
            staffId: ["Only ACTIVE staff members can be assigned."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (record.assignedStaffId === staff.id && record.status !== "NEW") {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `${staff.fullName} is already assigned to ${record.requestReference}.`,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const previousStaffName = record.assignedStaffName;
    const previousStatus = record.status;
    const nextStatus = record.status === "NEW" ? "ASSIGNED" : record.status;
    const nowIso = new Date().toISOString();

    record.assignedStaffId = staff.id;
    record.assignedStaffReference = staff.staffReference;
    record.assignedStaffName = staff.fullName;
    record.assignedStaffRoleLabel = staff.roleLabel;
    record.status = nextStatus;
    record.updatedBy = OWNER_ACTOR_LABEL;
    record.updatedAtIso = nowIso;

    const actionText = previousStaffName
      ? `Reassigned from ${previousStaffName} to ${staff.fullName}`
      : `Assigned to ${staff.fullName}`;

    record.activityLog.push({
      id: generateId("sr_act"),
      requestId: record.id,
      entryType: "ASSIGNMENT",
      action: actionText,
      fromStatus: previousStatus !== nextStatus ? previousStatus : undefined,
      toStatus: previousStatus !== nextStatus ? nextStatus : undefined,
      assignedStaffId: staff.id,
      assignedStaffReference: staff.staffReference,
      assignedStaffName: staff.fullName,
      noteText: input.note?.trim() || undefined,
      timestampIso: nowIso,
      actorLabel: OWNER_ACTOR_LABEL,
    });

    refreshComputedOverdue(record, getTodayIsoDate());
    persistRuntimeServiceRequests();

    if (input.idempotencyKey) {
      processedActionMutations.set(input.idempotencyKey, cloneData(record));
    }

    return buildSuccess(record, { propertyId: input.propertyId });
  }

  async updatePriority(
    input: UpdateServiceRequestPriorityInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>> {
    hydrateRuntimeStore();

    if (
      input.idempotencyKey &&
      processedActionMutations.has(input.idempotencyKey)
    ) {
      return buildSuccess(
        processedActionMutations.get(input.idempotencyKey)!,
        { propertyId: input.propertyId, idempotentReplay: true },
      );
    }

    const record = runtimeServiceRequests.find(
      (r) => r.id === input.requestId && r.propertyId === input.propertyId,
    );
    if (!record) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Service request could not be found in the selected property.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (record.status === "CLOSED" || record.status === "CANCELLED") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Priority cannot be changed on a ${record.status} service request.`,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (record.priority === input.priority) {
      return buildSuccess(
        refreshComputedOverdue(cloneData(record), getTodayIsoDate()),
        { propertyId: input.propertyId },
      );
    }

    const previousPriority = record.priority;
    const nowIso = new Date().toISOString();

    record.priority = input.priority;
    record.updatedBy = OWNER_ACTOR_LABEL;
    record.updatedAtIso = nowIso;
    record.activityLog.push({
      id: generateId("sr_act"),
      requestId: record.id,
      entryType: "PRIORITY_CHANGE",
      action: `Priority changed from ${previousPriority} to ${input.priority}`,
      noteText: input.note?.trim() || undefined,
      timestampIso: nowIso,
      actorLabel: OWNER_ACTOR_LABEL,
    });

    refreshComputedOverdue(record, getTodayIsoDate());
    persistRuntimeServiceRequests();

    if (input.idempotencyKey) {
      processedActionMutations.set(input.idempotencyKey, cloneData(record));
    }

    return buildSuccess(record, { propertyId: input.propertyId });
  }

  async transitionStatus(
    input: TransitionServiceRequestStatusInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>> {
    hydrateRuntimeStore();

    if (
      input.idempotencyKey &&
      processedActionMutations.has(input.idempotencyKey)
    ) {
      return buildSuccess(
        processedActionMutations.get(input.idempotencyKey)!,
        { propertyId: input.propertyId, idempotentReplay: true },
      );
    }

    const record = runtimeServiceRequests.find(
      (r) => r.id === input.requestId && r.propertyId === input.propertyId,
    );
    if (!record) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Service request could not be found in the selected property.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const allowedTargets = getAllowedServiceRequestTransitions(record.status);
    if (!allowedTargets.includes(input.targetStatus)) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Cannot transition service request from ${record.status} to ${input.targetStatus}.`,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (input.targetStatus === "ASSIGNED" && !record.assignedStaffId) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message:
            "Assign an active staff member before moving this request to ASSIGNED.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const resolutionNotes = input.resolutionNotes?.trim();
    if (input.targetStatus === "RESOLVED" && !resolutionNotes) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message:
            "Resolution notes are required when marking a service request as Resolved.",
          fieldErrors: {
            resolutionNotes: ["Please describe the resolution work completed."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const previousStatus = record.status;
    const nowIso = new Date().toISOString();
    const isReopen =
      previousStatus === "RESOLVED" && input.targetStatus === "IN_PROGRESS";

    record.status = input.targetStatus;
    record.updatedBy = OWNER_ACTOR_LABEL;
    record.updatedAtIso = nowIso;

    if (input.targetStatus === "RESOLVED" && resolutionNotes) {
      record.resolvedAtIso = nowIso;
      record.resolutionNotes = resolutionNotes;
    }

    let entryType: ServiceRequestActivityEntryDto["entryType"] =
      "STATUS_CHANGE";
    let action = `Status updated from ${previousStatus} to ${input.targetStatus}`;
    if (input.targetStatus === "RESOLVED") {
      entryType = "RESOLUTION";
      action = "Marked resolved with resolution notes";
    } else if (isReopen) {
      entryType = "REOPENED";
      action = "Reopened resolved request back to In Progress";
    } else if (input.targetStatus === "CLOSED") {
      action = "Request closed";
    } else if (input.targetStatus === "CANCELLED") {
      action = "Request cancelled";
    }

    // Prior resolution entries and work notes remain preserved inside record.activityLog.
    record.activityLog.push({
      id: generateId("sr_act"),
      requestId: record.id,
      entryType,
      action,
      fromStatus: previousStatus,
      toStatus: input.targetStatus,
      noteText:
        input.targetStatus === "RESOLVED"
          ? resolutionNotes
          : input.note?.trim() || undefined,
      timestampIso: nowIso,
      actorLabel: OWNER_ACTOR_LABEL,
    });

    refreshComputedOverdue(record, getTodayIsoDate());
    persistRuntimeServiceRequests();

    if (input.idempotencyKey) {
      processedActionMutations.set(input.idempotencyKey, cloneData(record));
    }

    return buildSuccess(record, { propertyId: input.propertyId });
  }

  async addWorkNote(
    input: AddServiceRequestWorkNoteInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>> {
    hydrateRuntimeStore();

    if (
      input.idempotencyKey &&
      processedActionMutations.has(input.idempotencyKey)
    ) {
      return buildSuccess(
        processedActionMutations.get(input.idempotencyKey)!,
        { propertyId: input.propertyId, idempotentReplay: true },
      );
    }

    const record = runtimeServiceRequests.find(
      (r) => r.id === input.requestId && r.propertyId === input.propertyId,
    );
    if (!record) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Service request could not be found in the selected property.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (record.status === "CLOSED" || record.status === "CANCELLED") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Work notes cannot be added after a request is ${record.status}.`,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const noteText = input.noteText.trim();
    if (!noteText) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Work note text is required.",
          fieldErrors: {
            noteText: ["Enter a work note before saving."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const nowIso = new Date().toISOString();
    record.updatedBy = OWNER_ACTOR_LABEL;
    record.updatedAtIso = nowIso;
    record.activityLog.push({
      id: generateId("sr_act"),
      requestId: record.id,
      entryType: "WORK_NOTE",
      action: "Work progress note added",
      noteText,
      timestampIso: nowIso,
      actorLabel: OWNER_ACTOR_LABEL,
    });

    refreshComputedOverdue(record, getTodayIsoDate());
    persistRuntimeServiceRequests();

    if (input.idempotencyKey) {
      processedActionMutations.set(input.idempotencyKey, cloneData(record));
    }

    return buildSuccess(record, { propertyId: input.propertyId });
  }
}
