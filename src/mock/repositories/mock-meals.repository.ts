import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import {
  doSubscriptionRangesOverlap,
  getAllowedMealSubscriptionTransitions,
  getMealDietLabel,
  isMealSubscriptionOngoing,
  resolveIsoWeekday,
} from "@/lib/validations/meals";
import {
  getTodayIsoDate,
  isValidCalendarIsoDate,
} from "@/lib/validations/public-search";
import {
  hydrateRuntimeStore,
  persistRuntimeMeals,
  persistRuntimeResidentRequests,
  runtimeMealAttendance,
  runtimeMealPlans,
  runtimeMealSchedules,
  runtimeMealSubscriptions,
  runtimePropertyMealConfigs,
  runtimeResidentMealRequests,
  runtimeResidents,
} from "@/mock/repositories/booking-inventory-store";
import type { IMealsRepository } from "@/mock/repositories/interfaces";
import {
  executeWithStoreRollback,
  listOrgScopedMasters,
  snapshotArrayStore,
  TenantIdempotencyCache,
} from "@/mock/repositories/repository-utils";
import {
  hasCallerPermission,
  requireOwnerOrStaffAccess,
  type VerifiedCallerContext,
} from "@/mock/repositories/tenant-context";
import type { ApiResponse, SupportedHttpErrorStatus } from "@/types/api";
import type {
  CreateOwnerMealSubscriptionInput,
  DynamicMasterOptionDto,
  MealResidentOptionDto,
  MealSlotCode,
  MealSubscriptionStatus,
  OwnerMealAttendanceDto,
  OwnerMealPlanDto,
  OwnerMealRequestListResultDto,
  OwnerMealScheduleEntryDto,
  OwnerMealsQueryParams,
  OwnerMealSubscriptionDto,
  OwnerMealsWorkspaceResultDto,
  OwnerPropertyMealConfigDto,
  OwnerRequestReviewFilterStatus,
  OwnerResidentMealRequestViewDto,
  PropertySummaryDto,
  RecordMealAttendanceInput,
  ReviewOwnerMealRequestInput,
  SaveMealScheduleEntryInput,
  SaveOwnerMealPlanInput,
  StoredResidentMealRequestRecord,
  TransitionMealSubscriptionInput,
  UpdatePropertyMealConfigInput,
} from "@/types/entities";

const scheduleMutationIdempotency =
  new TenantIdempotencyCache<OwnerMealScheduleEntryDto>();
const planMutationIdempotency = new TenantIdempotencyCache<OwnerMealPlanDto>();
const subMutationIdempotency =
  new TenantIdempotencyCache<OwnerMealSubscriptionDto>();
const attendanceMutationIdempotency =
  new TenantIdempotencyCache<OwnerMealAttendanceDto>();
const mealReviewIdempotency =
  new TenantIdempotencyCache<OwnerResidentMealRequestViewDto>();

type MealAccessMode =
  | "OPERATIONAL_DINING"
  | "ADMIN_CONFIG_PLANS"
  | "SUBSCRIPTION_OR_REVIEW";

function authorizeMealsAccess(
  propertyId: string,
  mode: MealAccessMode,
):
  | {
      ok: true;
      caller: VerifiedCallerContext;
      property: PropertySummaryDto;
    }
  | { ok: false; status: SupportedHttpErrorStatus; message: string } {
  if (mode === "OPERATIONAL_DINING") {
    const access = requireOwnerOrStaffAccess({
      propertyId,
      allowedRoles: ["ORG_OWNER", "ORG_ADMIN", "PROPERTY_MANAGER", "KITCHEN_STAFF"],
    });
    if (!access.ok || !access.data.property) {
      return {
        ok: false,
        status: access.ok ? 403 : access.status,
        message: access.ok
          ? "Unable to verify authorized property context."
          : access.message,
      };
    }
    const { caller, property } = access.data;
    if (
      caller.role !== "KITCHEN_STAFF" &&
      !hasCallerPermission(caller, "property.manage") &&
      !hasCallerPermission(caller, "stay.checkin")
    ) {
      return {
        ok: false,
        status: 403,
        message:
          "Insufficient permission for operational meal management workflows.",
      };
    }
    return { ok: true, caller, property };
  }

  if (mode === "ADMIN_CONFIG_PLANS") {
    const access = requireOwnerOrStaffAccess({
      propertyId,
      allowedRoles: ["ORG_OWNER", "ORG_ADMIN", "PROPERTY_MANAGER"],
      requiredPermission: "property.manage",
    });
    if (!access.ok || !access.data.property) {
      return {
        ok: false,
        status: access.ok ? 403 : access.status,
        message: access.ok
          ? "Unable to verify authorized property context."
          : access.message,
      };
    }
    return {
      ok: true,
      caller: access.data.caller,
      property: access.data.property,
    };
  }

  const access = requireOwnerOrStaffAccess({
    propertyId,
    allowedRoles: ["ORG_OWNER", "ORG_ADMIN", "PROPERTY_MANAGER"],
    requiredPermission: "stay.checkin",
  });
  if (!access.ok || !access.data.property) {
    return {
      ok: false,
      status: access.ok ? 403 : access.status,
      message: access.ok
        ? "Unable to verify authorized property context."
        : access.message,
    };
  }
  return {
    ok: true,
    caller: access.data.caller,
    property: access.data.property,
  };
}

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
    requestId: generateRequestId("MLS"),
  };
}

function getActiveMealSlotMasters(orgId: string): DynamicMasterOptionDto[] {
  return listOrgScopedMasters(orgId, "MEAL_SLOT", true);
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function nextSequenceRef(
  refs: string[],
  prefix: string,
): string {
  const regex = new RegExp(`${prefix}-\\d{4}-(\\d+)`);
  const nums = refs
    .map((r) => {
      const m = r.match(regex);
      return m ? Number(m[1]) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  let candidate = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  let ref = `${prefix}-2026-${String(candidate).padStart(4, "0")}`;
  while (refs.includes(ref)) {
    candidate += 1;
    ref = `${prefix}-2026-${String(candidate).padStart(4, "0")}`;
  }
  return ref;
}

function resolvePropertyMealConfig(
  orgId: string,
  propertyId: string,
  actorLabel: string,
): OwnerPropertyMealConfigDto {
  const existing = runtimePropertyMealConfigs.find(
    (c) => c.orgId === orgId && c.propertyId === propertyId,
  );
  if (existing) return existing;
  return {
    orgId,
    propertyId,
    mealsServiceEnabled: false,
    mealPolicyNote: "No meal service configured for this property.",
    updatedAtIso: new Date().toISOString(),
    updatedBy: actorLabel,
    isDemoMock: true,
  };
}

function buildEligibleResidents(
  orgId: string,
  propertyId: string,
  includeReserved: boolean,
): MealResidentOptionDto[] {
  return runtimeResidents
    .filter(
      (res) =>
        res.orgId === orgId &&
        res.propertyId === propertyId &&
        (res.residentStatus === "ACTIVE" ||
          res.residentStatus === "NOTICE_PERIOD" ||
          (includeReserved && res.residentStatus === "RESERVED")),
    )
    .sort((a, b) => a.residentReference.localeCompare(b.residentReference))
    .map((res) => ({
      id: res.id,
      residentReference: res.residentReference,
      fullName: res.fullName,
      assignedRoomNo: res.assignedRoomNo,
      residentStatus: res.residentStatus,
    }));
}

export class MockMealsRepository implements IMealsRepository {
  async getOwnerMealsWorkspace(
    params: OwnerMealsQueryParams,
  ): Promise<ApiResponse<OwnerMealsWorkspaceResultDto>> {
    hydrateRuntimeStore();
    const auth = authorizeMealsAccess(params.propertyId, "OPERATIONAL_DINING");
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { caller, property } = auth;
    const config = cloneData(
      resolvePropertyMealConfig(caller.orgId, property.id, caller.actorLabel),
    );
    const slotOptions = getActiveMealSlotMasters(caller.orgId);
    const todayIso = getTodayIsoDate();

    const propertySchedules = runtimeMealSchedules.filter(
      (s) => s.orgId === caller.orgId && s.propertyId === property.id,
    );
    const propertyPlans = runtimeMealPlans.filter(
      (p) => p.orgId === caller.orgId && p.propertyId === property.id,
    );
    const propertySubscriptions = runtimeMealSubscriptions.filter(
      (s) => s.orgId === caller.orgId && s.propertyId === property.id,
    );
    const propertyAttendance = runtimeMealAttendance.filter(
      (a) => a.orgId === caller.orgId && a.propertyId === property.id,
    );

    const todaySchedules = config.mealsServiceEnabled
      ? propertySchedules.filter((s) => s.scheduleDate === todayIso)
      : [];
    const todayAttendance = config.mealsServiceEnabled
      ? propertyAttendance.filter((a) => a.attendanceDate === todayIso)
      : [];

    const summary = {
      property: cloneData(property),
      mealsServiceEnabled: config.mealsServiceEnabled,
      activePlansCount: propertyPlans.filter((p) => p.status === "ACTIVE").length,
      totalPlansCount: propertyPlans.length,
      activeSubscriptionsCount: propertySubscriptions.filter(
        (s) => s.status === "ACTIVE",
      ).length,
      pausedSubscriptionsCount: propertySubscriptions.filter(
        (s) => s.status === "PAUSED",
      ).length,
      todayScheduledMealsCount: todaySchedules.length,
      todayPublishedMealsCount: todaySchedules.filter(
        (s) => s.publishStatus === "PUBLISHED",
      ).length,
      todayAttendanceLoggedCount: todayAttendance.length,
      todayAttendancePresentCount: todayAttendance.filter(
        (a) => a.status === "PRESENT" || a.status === "GUEST_MEAL",
      ).length,
    };

    let filteredSchedules = cloneData(propertySchedules);
    if (params.scheduleSearch?.trim()) {
      const q = params.scheduleSearch.trim().toLowerCase();
      filteredSchedules = filteredSchedules.filter(
        (s) =>
          s.scheduleReference.toLowerCase().includes(q) ||
          s.mealName.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.slotLabel.toLowerCase().includes(q) ||
          s.dayLabel.toLowerCase().includes(q),
      );
    }
    if (
      params.scheduleDate &&
      isValidCalendarIsoDate(params.scheduleDate)
    ) {
      filteredSchedules = filteredSchedules.filter(
        (s) => s.scheduleDate === params.scheduleDate,
      );
    }
    if (params.scheduleSlot && params.scheduleSlot !== "ALL") {
      filteredSchedules = filteredSchedules.filter(
        (s) => s.slotCode === params.scheduleSlot,
      );
    }
    if (params.scheduleStatus && params.scheduleStatus !== "ALL") {
      filteredSchedules = filteredSchedules.filter(
        (s) => s.publishStatus === params.scheduleStatus,
      );
    }

    const slotSortIndex = new Map<string, number>(
      slotOptions.map((opt) => [opt.code, opt.sortOrder]),
    );
    filteredSchedules.sort((a, b) => {
      const dateCmp = a.scheduleDate.localeCompare(b.scheduleDate);
      if (dateCmp !== 0) return dateCmp;
      return (slotSortIndex.get(a.slotCode) ?? 99) - (slotSortIndex.get(b.slotCode) ?? 99);
    });

    const sortedPlans = cloneData(propertyPlans).sort((a, b) =>
      a.status === b.status
        ? a.name.localeCompare(b.name)
        : a.status === "ACTIVE"
          ? -1
          : 1,
    );

    const isKitchenOnly = caller.role === "KITCHEN_STAFF";
    let filteredSubs = isKitchenOnly ? [] : cloneData(propertySubscriptions);
    if (!isKitchenOnly && params.subscriptionSearch?.trim()) {
      const q = params.subscriptionSearch.trim().toLowerCase();
      filteredSubs = filteredSubs.filter(
        (sub) =>
          sub.subscriptionReference.toLowerCase().includes(q) ||
          sub.residentName.toLowerCase().includes(q) ||
          sub.residentReference.toLowerCase().includes(q) ||
          sub.mealPlanName.toLowerCase().includes(q),
      );
    }
    if (!isKitchenOnly && params.subscriptionStatus && params.subscriptionStatus !== "ALL") {
      filteredSubs = filteredSubs.filter(
        (sub) => sub.status === params.subscriptionStatus,
      );
    }
    filteredSubs.sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso));

    let filteredAttendance = cloneData(propertyAttendance);
    if (
      params.attendanceDate &&
      isValidCalendarIsoDate(params.attendanceDate)
    ) {
      filteredAttendance = filteredAttendance.filter(
        (att) => att.attendanceDate === params.attendanceDate,
      );
    }
    if (params.attendanceSlot && params.attendanceSlot !== "ALL") {
      filteredAttendance = filteredAttendance.filter(
        (att) => att.slotCode === params.attendanceSlot,
      );
    }
    filteredAttendance.sort((a, b) =>
      b.recordedAtIso.localeCompare(a.recordedAtIso),
    );

    return buildSuccess(
      {
        config,
        summary,
        slotOptions,
        schedules: filteredSchedules,
        plans: sortedPlans,
        subscriptions: filteredSubs,
        attendance: filteredAttendance,
        eligibleResidents: isKitchenOnly
          ? []
          : buildEligibleResidents(caller.orgId, property.id, true),
        attendanceResidents: buildEligibleResidents(caller.orgId, property.id, false),
      },
      { propertyId: property.id, orgId: caller.orgId },
    );
  }

  async updatePropertyMealConfig(
    input: UpdatePropertyMealConfigInput,
  ): Promise<ApiResponse<OwnerPropertyMealConfigDto>> {
    hydrateRuntimeStore();
    const auth = authorizeMealsAccess(input.propertyId, "ADMIN_CONFIG_PLANS");
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { caller, property } = auth;
    const nowIso = new Date().toISOString();

    try {
      let savedCfg: OwnerPropertyMealConfigDto | undefined;
      executeWithStoreRollback(
        [snapshotArrayStore(runtimePropertyMealConfigs)],
        () => {
          const existingCfg = runtimePropertyMealConfigs.find(
            (c) => c.orgId === caller.orgId && c.propertyId === property.id,
          );
          if (!existingCfg) {
            savedCfg = {
              orgId: caller.orgId,
              propertyId: property.id,
              mealsServiceEnabled: input.mealsServiceEnabled,
              mealPolicyNote: input.mealPolicyNote.trim(),
              updatedAtIso: nowIso,
              updatedBy: caller.actorLabel,
              isDemoMock: true,
            };
            runtimePropertyMealConfigs.push(savedCfg);
          } else {
            existingCfg.orgId = caller.orgId;
            existingCfg.mealsServiceEnabled = input.mealsServiceEnabled;
            existingCfg.mealPolicyNote =
              input.mealPolicyNote.trim() || existingCfg.mealPolicyNote;
            existingCfg.updatedAtIso = nowIso;
            existingCfg.updatedBy = caller.actorLabel;
            savedCfg = existingCfg;
          }
          persistRuntimeMeals();
        },
      );
      return buildSuccess(savedCfg!, { propertyId: property.id, orgId: caller.orgId });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to save meal configuration due to a persistence failure. Changes were rolled back.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }
  }

  async saveMealScheduleEntry(
    input: SaveMealScheduleEntryInput,
  ): Promise<ApiResponse<OwnerMealScheduleEntryDto>> {
    hydrateRuntimeStore();
    const auth = authorizeMealsAccess(input.propertyId, "OPERATIONAL_DINING");
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { caller, property } = auth;
    const scopeKey = `${property.id}:msch:${input.scheduleId ?? "new"}`;
    if (input.idempotencyKey) {
      const cached = scheduleMutationIdempotency.get(
        caller,
        "saveMealScheduleEntry",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          propertyId: property.id,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated server error while saving the menu entry. Your form values were preserved—please retry.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const cfg = resolvePropertyMealConfig(
      caller.orgId,
      property.id,
      caller.actorLabel,
    );
    if (!cfg.mealsServiceEnabled) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Meal service is currently disabled for ${property.name}. Enable meal service before creating or editing menus.`,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const slotMaster = getActiveMealSlotMasters(caller.orgId).find(
      (m) => m.code === input.slotCode,
    );
    if (!slotMaster) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Selected meal slot is invalid or inactive in Dynamic Masters.",
          fieldErrors: { slotCode: ["Select an active meal slot."] },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (!isValidCalendarIsoDate(input.scheduleDate)) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Enter a valid schedule date.",
          fieldErrors: { scheduleDate: ["Enter a valid calendar date."] },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const mealName = input.mealName.trim();
    const description = input.description.trim();
    if (!mealName || !description) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Meal name and description are required.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (input.scheduleId) {
      const existingCheck = runtimeMealSchedules.find(
        (s) => s.orgId === caller.orgId && s.id === input.scheduleId,
      );
      if (!existingCheck) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message: "Menu schedule entry could not be found in this property.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      if (existingCheck.propertyId !== property.id) {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message: "Cross-property menu modification is forbidden.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
    }

    const duplicate = runtimeMealSchedules.find(
      (s) =>
        s.orgId === caller.orgId &&
        s.propertyId === property.id &&
        s.scheduleDate === input.scheduleDate &&
        s.slotCode === input.slotCode &&
        s.id !== input.scheduleId,
    );
    if (duplicate) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `A ${slotMaster.label} menu already exists on ${input.scheduleDate} for ${property.name} (${duplicate.scheduleReference}). Edit the existing entry instead.`,
          fieldErrors: {
            slotCode: [
              `${slotMaster.label} is already scheduled on ${input.scheduleDate}.`,
            ],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { dayCode, dayLabel } = resolveIsoWeekday(input.scheduleDate);
    const nowIso = new Date().toISOString();
    const timeWindow =
      slotMaster.metadata?.timeWindow ?? "Scheduled dining window";

    try {
      let saved: OwnerMealScheduleEntryDto | undefined;
      executeWithStoreRollback([snapshotArrayStore(runtimeMealSchedules)], () => {
        if (input.scheduleId) {
          const existing = runtimeMealSchedules.find(
            (s) =>
              s.orgId === caller.orgId &&
              s.id === input.scheduleId &&
              s.propertyId === property.id,
          )!;
          existing.scheduleDate = input.scheduleDate;
          existing.dayCode = dayCode;
          existing.dayLabel = dayLabel;
          existing.slotCode = input.slotCode;
          existing.slotLabel = slotMaster.label;
          existing.timeWindow = timeWindow;
          existing.mealName = mealName;
          existing.description = description;
          existing.dietType = input.dietType;
          existing.dietLabel = getMealDietLabel(input.dietType);
          existing.publishStatus = input.publishStatus;
          existing.updatedAtIso = nowIso;
          saved = existing;
        } else {
          saved = {
            id: generateId("msch"),
            scheduleReference: nextSequenceRef(
              runtimeMealSchedules
                .filter((s) => s.orgId === caller.orgId)
                .map((s) => s.scheduleReference),
              "MSCH",
            ),
            orgId: caller.orgId,
            propertyId: property.id,
            propertyName: property.name,
            propertyCode: property.code,
            scheduleDate: input.scheduleDate,
            dayCode,
            dayLabel,
            slotCode: input.slotCode,
            slotLabel: slotMaster.label,
            timeWindow,
            mealName,
            description,
            dietType: input.dietType,
            dietLabel: getMealDietLabel(input.dietType),
            publishStatus: input.publishStatus,
            createdAtIso: nowIso,
            updatedAtIso: nowIso,
            isDemoMock: true,
          };
          runtimeMealSchedules.unshift(saved);
        }
        persistRuntimeMeals();
      });

      if (input.idempotencyKey && saved) {
        scheduleMutationIdempotency.set(
          caller,
          "saveMealScheduleEntry",
          scopeKey,
          input.idempotencyKey,
          saved,
        );
      }

      return buildSuccess(saved!, { propertyId: property.id, orgId: caller.orgId });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Menu schedule entry could not be persisted and was rolled back cleanly.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }
  }

  async saveOwnerMealPlan(
    input: SaveOwnerMealPlanInput,
  ): Promise<ApiResponse<OwnerMealPlanDto>> {
    hydrateRuntimeStore();
    const auth = authorizeMealsAccess(input.propertyId, "ADMIN_CONFIG_PLANS");
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { caller, property } = auth;
    const scopeKey = `${property.id}:mplan:${input.planId ?? "new"}`;
    if (input.idempotencyKey) {
      const cached = planMutationIdempotency.get(
        caller,
        "saveOwnerMealPlan",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          propertyId: property.id,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated server error while saving the meal plan. Your form values were preserved—please retry.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const cfg = resolvePropertyMealConfig(
      caller.orgId,
      property.id,
      caller.actorLabel,
    );
    if (!cfg.mealsServiceEnabled) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Meal service is disabled for ${property.name}. Enable meal service before creating or modifying meal plans.`,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const name = input.name.trim();
    const description = input.description.trim();
    if (!name || !description) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Plan name and description are required.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (
      typeof input.monthlyPrice !== "number" ||
      Number.isNaN(input.monthlyPrice) ||
      input.monthlyPrice < 0
    ) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Plan price must be a non-negative number.",
          fieldErrors: { monthlyPrice: ["Enter a valid non-negative price."] },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const activeSlotCodes = new Set(
      getActiveMealSlotMasters(caller.orgId).map((s) => s.code),
    );
    const uniqueSlots = Array.from(new Set(input.includedSlots)).filter((s) =>
      activeSlotCodes.has(s),
    ) as MealSlotCode[];
    if (uniqueSlots.length === 0) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Select at least one active meal slot.",
          fieldErrors: {
            includedSlots: ["At least one active meal slot is required."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (input.planId) {
      const existingCheck = runtimeMealPlans.find(
        (p) => p.orgId === caller.orgId && p.id === input.planId,
      );
      if (!existingCheck) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message: "Meal plan could not be found in this property.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      if (existingCheck.propertyId !== property.id) {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message: "Cross-property meal plan modification is forbidden.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
    }

    const duplicateName = runtimeMealPlans.find(
      (p) =>
        p.orgId === caller.orgId &&
        p.propertyId === property.id &&
        p.name.trim().toLowerCase() === name.toLowerCase() &&
        p.id !== input.planId,
    );
    if (duplicateName) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `A meal plan named "${name}" already exists in ${property.name}.`,
          fieldErrors: {
            name: ["Plan name must be unique within the selected property."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const nowIso = new Date().toISOString();
    try {
      let saved: OwnerMealPlanDto | undefined;
      executeWithStoreRollback([snapshotArrayStore(runtimeMealPlans)], () => {
        if (input.planId) {
          const existing = runtimeMealPlans.find(
            (p) =>
              p.orgId === caller.orgId &&
              p.id === input.planId &&
              p.propertyId === property.id,
          )!;
          existing.name = name;
          existing.description = description;
          existing.includedSlots = uniqueSlots;
          existing.dietType = input.dietType;
          existing.monthlyPrice = Math.round(input.monthlyPrice);
          existing.billingInterval = input.billingInterval;
          existing.status = input.status;
          existing.updatedAtIso = nowIso;
          saved = existing;
        } else {
          saved = {
            id: generateId("mplan"),
            planReference: nextSequenceRef(
              runtimeMealPlans
                .filter((p) => p.orgId === caller.orgId)
                .map((p) => p.planReference),
              "MLP",
            ),
            orgId: caller.orgId,
            propertyId: property.id,
            propertyName: property.name,
            propertyCode: property.code,
            name,
            description,
            includedSlots: uniqueSlots,
            dietType: input.dietType,
            monthlyPrice: Math.round(input.monthlyPrice),
            billingInterval: input.billingInterval,
            status: input.status,
            createdAtIso: nowIso,
            updatedAtIso: nowIso,
            isDemoMock: true,
          };
          runtimeMealPlans.unshift(saved);
        }
        persistRuntimeMeals();
      });

      if (input.idempotencyKey && saved) {
        planMutationIdempotency.set(
          caller,
          "saveOwnerMealPlan",
          scopeKey,
          input.idempotencyKey,
          saved,
        );
      }

      return buildSuccess(saved!, { propertyId: property.id, orgId: caller.orgId });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Meal plan could not be saved and was rolled back atomically.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }
  }

  async createOwnerMealSubscription(
    input: CreateOwnerMealSubscriptionInput,
  ): Promise<ApiResponse<OwnerMealSubscriptionDto>> {
    hydrateRuntimeStore();
    const auth = authorizeMealsAccess(
      input.propertyId,
      "SUBSCRIPTION_OR_REVIEW",
    );
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { caller, property } = auth;
    const scopeKey = `${property.id}:msub_create:${input.residentId}`;
    if (input.idempotencyKey) {
      const cached = subMutationIdempotency.get(
        caller,
        "createOwnerMealSubscription",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          propertyId: property.id,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated server error while saving the meal subscription. Your form values were preserved—please retry.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const cfg = resolvePropertyMealConfig(
      caller.orgId,
      property.id,
      caller.actorLabel,
    );
    if (!cfg.mealsServiceEnabled) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Meal service is disabled for ${property.name}. Subscriptions cannot be created while dining service is inactive.`,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const resident = runtimeResidents.find(
      (r) =>
        r.orgId === caller.orgId &&
        r.id === input.residentId &&
        r.propertyId === property.id,
    );
    if (!resident) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Selected resident does not belong to the active property.",
          fieldErrors: {
            residentId: ["Select a resident in the active property."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (
      resident.residentStatus !== "ACTIVE" &&
      resident.residentStatus !== "NOTICE_PERIOD" &&
      resident.residentStatus !== "RESERVED"
    ) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `${resident.fullName} has stay status ${resident.residentStatus} and is not eligible for a meal subscription.`,
          fieldErrors: {
            residentId: ["Only active, notice-period, or reserved residents can subscribe."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const plan = runtimeMealPlans.find(
      (p) =>
        p.orgId === caller.orgId &&
        p.id === input.mealPlanId &&
        p.propertyId === property.id,
    );
    if (!plan) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Selected meal plan does not belong to the active property.",
          fieldErrors: {
            mealPlanId: ["Select a meal plan configured for this property."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (plan.status !== "ACTIVE") {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `Meal plan "${plan.name}" is INACTIVE and cannot be assigned to new subscriptions.`,
          fieldErrors: {
            mealPlanId: ["Only ACTIVE meal plans can be assigned."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const startDate = input.startDate.trim();
    const endDate = input.endDate?.trim() || undefined;
    if (
      !isValidCalendarIsoDate(startDate) ||
      (endDate && !isValidCalendarIsoDate(endDate))
    ) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Enter valid subscription dates.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (endDate && endDate < startDate) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Subscription end date cannot be earlier than start date.",
          fieldErrors: {
            endDate: ["End date must be on or after the start date."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const overlap = runtimeMealSubscriptions.find(
      (sub) =>
        sub.orgId === caller.orgId &&
        sub.propertyId === property.id &&
        sub.residentId === resident.id &&
        isMealSubscriptionOngoing(sub.status) &&
        doSubscriptionRangesOverlap(
          startDate,
          endDate,
          sub.startDate,
          sub.endDate,
        ),
    );
    if (overlap) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `${resident.fullName} already has an overlapping ${overlap.status} subscription (${overlap.subscriptionReference} · ${overlap.mealPlanName}). Pause/cancel or wait until it ends before enrolling another plan.`,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const nowIso = new Date().toISOString();
    const subId = generateId("msub");
    const created: OwnerMealSubscriptionDto = {
      id: subId,
      subscriptionReference: nextSequenceRef(
        runtimeMealSubscriptions
          .filter((s) => s.orgId === caller.orgId)
          .map((s) => s.subscriptionReference),
        "MSUB",
      ),
      orgId: caller.orgId,
      propertyId: property.id,
      propertyName: property.name,
      residentId: resident.id,
      residentReference: resident.residentReference,
      residentName: resident.fullName,
      assignedRoomNo: resident.assignedRoomNo,
      mealPlanId: plan.id,
      mealPlanReference: plan.planReference,
      mealPlanName: plan.name,
      planPrice: plan.monthlyPrice,
      billingInterval: plan.billingInterval,
      startDate,
      endDate,
      status: "ACTIVE",
      notes: input.notes?.trim() || undefined,
      activityLog: [
        {
          id: generateId("msub_act"),
          action: `Enrolled in ${plan.name}`,
          toStatus: "ACTIVE",
          note: input.notes?.trim() || undefined,
          timestampIso: nowIso,
          actorLabel: caller.actorLabel,
        },
      ],
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      isDemoMock: true,
    };

    try {
      executeWithStoreRollback(
        [snapshotArrayStore(runtimeMealSubscriptions)],
        () => {
          runtimeMealSubscriptions.unshift(created);
          persistRuntimeMeals();
        },
      );
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to save meal subscription due to persistence failure. Changes were rolled back.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (input.idempotencyKey) {
      subMutationIdempotency.set(
        caller,
        "createOwnerMealSubscription",
        scopeKey,
        input.idempotencyKey,
        created,
      );
    }

    return buildSuccess(created, { propertyId: property.id, orgId: caller.orgId });
  }

  async transitionMealSubscription(
    input: TransitionMealSubscriptionInput,
  ): Promise<ApiResponse<OwnerMealSubscriptionDto>> {
    hydrateRuntimeStore();
    const auth = authorizeMealsAccess(
      input.propertyId,
      "SUBSCRIPTION_OR_REVIEW",
    );
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { caller, property } = auth;
    const scopeKey = `${property.id}:msub_tr:${input.subscriptionId}`;
    if (input.idempotencyKey) {
      const cached = subMutationIdempotency.get(
        caller,
        "transitionMealSubscription",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          propertyId: property.id,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    const sub = runtimeMealSubscriptions.find(
      (s) => s.orgId === caller.orgId && s.id === input.subscriptionId,
    );
    if (!sub) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Meal subscription could not be found in this property.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }
    if (sub.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Cross-property meal subscription modification is forbidden.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (sub.status === "CANCELLED" || sub.status === "EXPIRED") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Cannot modify a subscription after it is ${sub.status}.`,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const nowIso = new Date().toISOString();
    const notesParts: string[] = [];
    let nextPlan: OwnerMealPlanDto | undefined;

    if (input.newMealPlanId && input.newMealPlanId !== sub.mealPlanId) {
      nextPlan = runtimeMealPlans.find(
        (p) =>
          p.orgId === caller.orgId &&
          p.id === input.newMealPlanId &&
          p.propertyId === property.id,
      );
      if (!nextPlan) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message: "Selected meal plan does not belong to the active property.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      if (nextPlan.status !== "ACTIVE") {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message: `Cannot switch to inactive plan "${nextPlan.name}".`,
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      notesParts.push(`Changed plan from ${sub.mealPlanName} to ${nextPlan.name}`);
    }

    let cleanEnd: string | undefined;
    if (input.endDate !== undefined) {
      const candidateEnd = input.endDate.trim();
      if (candidateEnd) {
        if (!isValidCalendarIsoDate(candidateEnd) || candidateEnd < sub.startDate) {
          return {
            success: false,
            error: createApiErrorDetail(422, {
              message: "Subscription end date must be valid and on or after start date.",
            }),
            requestId: generateRequestId("ERR"),
          };
        }
        cleanEnd = candidateEnd;
        notesParts.push(`Updated end date to ${cleanEnd}`);
      }
    }

    const prevStatus: MealSubscriptionStatus = sub.status;
    let nextStatus: MealSubscriptionStatus = prevStatus;
    if (input.targetStatus && input.targetStatus !== prevStatus) {
      const allowed = getAllowedMealSubscriptionTransitions(prevStatus);
      if (!allowed.includes(input.targetStatus)) {
        return {
          success: false,
          error: createApiErrorDetail(409, {
            message: `Transition from ${prevStatus} to ${input.targetStatus} is not allowed.`,
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      nextStatus = input.targetStatus;
      notesParts.push(`Status changed from ${prevStatus} to ${nextStatus}`);
    }

    if (notesParts.length === 0) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "No subscription status, plan, or date change was requested.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    try {
      let updatedSub: OwnerMealSubscriptionDto | undefined;
      executeWithStoreRollback(
        [snapshotArrayStore(runtimeMealSubscriptions)],
        () => {
          const liveSub = runtimeMealSubscriptions.find(
            (s) =>
              s.orgId === caller.orgId &&
              s.id === sub.id &&
              s.propertyId === property.id,
          )!;
          if (nextPlan) {
            liveSub.mealPlanId = nextPlan.id;
            liveSub.mealPlanReference = nextPlan.planReference;
            liveSub.mealPlanName = nextPlan.name;
            liveSub.planPrice = nextPlan.monthlyPrice;
            liveSub.billingInterval = nextPlan.billingInterval;
          }
          if (cleanEnd) {
            liveSub.endDate = cleanEnd;
          }
          if (nextStatus !== prevStatus) {
            liveSub.status = nextStatus;
          }
          liveSub.updatedAtIso = nowIso;
          liveSub.activityLog.push({
            id: generateId("msub_act"),
            action: notesParts.join(" · "),
            fromStatus: prevStatus !== nextStatus ? prevStatus : undefined,
            toStatus: prevStatus !== nextStatus ? nextStatus : undefined,
            note: input.note?.trim() || undefined,
            timestampIso: nowIso,
            actorLabel: caller.actorLabel,
          });
          persistRuntimeMeals();
          updatedSub = liveSub;
        },
      );

      if (input.idempotencyKey && updatedSub) {
        subMutationIdempotency.set(
          caller,
          "transitionMealSubscription",
          scopeKey,
          input.idempotencyKey,
          updatedSub,
        );
      }

      return buildSuccess(updatedSub!, {
        propertyId: property.id,
        orgId: caller.orgId,
      });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Subscription update failed during persistence and was rolled back cleanly.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }
  }

  async recordMealAttendance(
    input: RecordMealAttendanceInput,
  ): Promise<ApiResponse<OwnerMealAttendanceDto>> {
    hydrateRuntimeStore();
    const auth = authorizeMealsAccess(input.propertyId, "OPERATIONAL_DINING");
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { caller, property } = auth;
    const scopeKey = `${property.id}:matt:${input.attendanceDate}:${input.slotCode}:${input.residentId}`;
    if (input.idempotencyKey) {
      const cached = attendanceMutationIdempotency.get(
        caller,
        "recordMealAttendance",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          propertyId: property.id,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated server error while logging meal attendance. Your inputs were preserved—please retry.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const cfg = resolvePropertyMealConfig(
      caller.orgId,
      property.id,
      caller.actorLabel,
    );
    if (!cfg.mealsServiceEnabled) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Meal service is disabled for ${property.name}. Attendance cannot be logged while dining service is inactive.`,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const todayIso = getTodayIsoDate();
    if (
      !isValidCalendarIsoDate(input.attendanceDate) ||
      input.attendanceDate > todayIso
    ) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Attendance date must be today or an earlier valid date.",
          fieldErrors: {
            attendanceDate: ["Attendance cannot be logged for a future date."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const slotMaster = getActiveMealSlotMasters(caller.orgId).find(
      (m) => m.code === input.slotCode,
    );
    if (!slotMaster) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Invalid meal slot.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const resident = runtimeResidents.find(
      (r) =>
        r.orgId === caller.orgId &&
        r.id === input.residentId &&
        r.propertyId === property.id,
    );
    if (!resident) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Selected resident does not belong to the active property.",
          fieldErrors: {
            residentId: ["Select a checked-in resident in this property."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (
      resident.residentStatus !== "ACTIVE" &&
      resident.residentStatus !== "NOTICE_PERIOD"
    ) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `${resident.fullName} is ${resident.residentStatus}; only checked-in Active or Notice Period residents can log dining attendance.`,
          fieldErrors: {
            residentId: ["Only checked-in residents can log meal attendance."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const duplicate = runtimeMealAttendance.find(
      (a) =>
        a.orgId === caller.orgId &&
        a.propertyId === property.id &&
        a.attendanceDate === input.attendanceDate &&
        a.slotCode === input.slotCode &&
        a.residentId === resident.id,
    );
    if (duplicate) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `${resident.fullName} already has a ${duplicate.status} log for ${slotMaster.label} on ${input.attendanceDate} (${duplicate.attendanceReference}).`,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const activeSub = runtimeMealSubscriptions.find(
      (s) =>
        s.orgId === caller.orgId &&
        s.propertyId === property.id &&
        s.residentId === resident.id &&
        s.status === "ACTIVE",
    );

    const nowIso = new Date().toISOString();
    const created: OwnerMealAttendanceDto = {
      id: generateId("matt"),
      attendanceReference: nextSequenceRef(
        runtimeMealAttendance
          .filter((a) => a.orgId === caller.orgId)
          .map((a) => a.attendanceReference),
        "MATT",
      ),
      orgId: caller.orgId,
      propertyId: property.id,
      attendanceDate: input.attendanceDate,
      slotCode: input.slotCode,
      slotLabel: slotMaster.label,
      residentId: resident.id,
      residentReference: resident.residentReference,
      residentName: resident.fullName,
      assignedRoomNo: resident.assignedRoomNo,
      subscriptionId: activeSub?.id,
      status: input.status,
      notes: input.notes?.trim() || undefined,
      recordedAtIso: nowIso,
      recordedBy: caller.actorLabel,
      isDemoMock: true,
    };

    try {
      executeWithStoreRollback(
        [snapshotArrayStore(runtimeMealAttendance)],
        () => {
          runtimeMealAttendance.unshift(created);
          persistRuntimeMeals();
        },
      );
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to save meal attendance due to persistence failure. Changes were rolled back.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (input.idempotencyKey) {
      attendanceMutationIdempotency.set(
        caller,
        "recordMealAttendance",
        scopeKey,
        input.idempotencyKey,
        created,
      );
    }

    return buildSuccess(created, { propertyId: property.id, orgId: caller.orgId });
  }

  async listOwnerResidentMealRequests(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerRequestReviewFilterStatus;
    },
  ): Promise<ApiResponse<OwnerMealRequestListResultDto>> {
    hydrateRuntimeStore();
    const auth = authorizeMealsAccess(propertyId, "SUBSCRIPTION_OR_REVIEW");
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("MLS"),
      };
    }

    const { caller, property } = auth;
    const toViewDto = (
      req: StoredResidentMealRequestRecord,
    ): OwnerResidentMealRequestViewDto => {
      const residentSubs = runtimeMealSubscriptions
        .filter(
          (s) =>
            s.orgId === caller.orgId &&
            s.propertyId === property.id &&
            s.residentId === req.residentId,
        )
        .sort((a, b) => b.startDate.localeCompare(a.startDate));
      const ongoing =
        residentSubs.find((s) => s.status === "ACTIVE" || s.status === "PAUSED") ??
        residentSubs[0];
      return {
        id: req.id,
        requestReference: req.requestReference,
        orgId: req.orgId,
        residentId: req.residentId,
        residentReference: req.residentReference,
        residentName: req.residentName,
        propertyId: req.propertyId,
        propertyName: property.name,
        requestType: req.requestType,
        mealPlanId: req.mealPlanId,
        mealPlanName: req.mealPlanName,
        preferredStartDate: req.preferredStartDate,
        dietaryPreference: req.dietaryPreference,
        reason: req.reason,
        currentSubscriptionStatus: ongoing ? ongoing.status : "NONE",
        currentSubscriptionPlanName: ongoing?.mealPlanName,
        status: req.status,
        createdAtIso: req.createdAtIso,
        reviewedAtIso: req.reviewedAtIso,
        reviewedBy: req.reviewedBy,
        ownerDecisionNote: req.ownerDecisionNote,
        resultingSubscriptionId: req.resultingSubscriptionId,
        isDemoMock: true,
      };
    };

    const scopedAll = runtimeResidentMealRequests
      .filter((r) => r.orgId === caller.orgId && r.propertyId === property.id)
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso))
      .map(toViewDto);

    const pendingCount = scopedAll.filter(
      (r) => r.status === "PENDING_OWNER_REVIEW",
    ).length;
    const approvedCount = scopedAll.filter((r) => r.status === "APPROVED").length;
    const rejectedCount = scopedAll.filter((r) => r.status === "REJECTED").length;
    const withdrawnCount = scopedAll.filter(
      (r) => r.status === "WITHDRAWN" || r.status === "CANCELLED_BY_RESIDENT",
    ).length;

    let filtered = scopedAll;
    if (params?.status && params.status !== "ALL") {
      filtered = filtered.filter((r) => {
        if (params.status === "WITHDRAWN") {
          return r.status === "WITHDRAWN" || r.status === "CANCELLED_BY_RESIDENT";
        }
        return r.status === params.status;
      });
    }
    const q = params?.search?.trim().toLowerCase() ?? "";
    if (q) {
      filtered = filtered.filter(
        (r) =>
          r.requestReference.toLowerCase().includes(q) ||
          r.residentName.toLowerCase().includes(q) ||
          r.residentReference.toLowerCase().includes(q) ||
          (r.mealPlanName?.toLowerCase().includes(q) ?? false),
      );
    }

    return buildSuccess(
      {
        items: filtered,
        pendingCount,
        approvedCount,
        rejectedCount,
        withdrawnCount,
      },
      { propertyId: property.id, orgId: caller.orgId },
    );
  }

  async reviewResidentMealRequest(
    input: ReviewOwnerMealRequestInput,
  ): Promise<ApiResponse<OwnerResidentMealRequestViewDto>> {
    hydrateRuntimeStore();
    const auth = authorizeMealsAccess(
      input.propertyId,
      "SUBSCRIPTION_OR_REVIEW",
    );
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, { message: auth.message }),
        requestId: generateRequestId("MLS"),
      };
    }

    const { caller, property } = auth;
    const scopeKey = `${property.id}:mrq_rev:${input.requestId}`;
    if (input.idempotencyKey) {
      const cached = mealReviewIdempotency.get(
        caller,
        "reviewResidentMealRequest",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          propertyId: property.id,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated server error while reviewing resident meal request. Request and subscriptions are preserved — please retry.",
        }),
        requestId: generateRequestId("MLS"),
      };
    }

    const req = runtimeResidentMealRequests.find(
      (r) => r.orgId === caller.orgId && r.id === input.requestId.trim(),
    );
    if (!req) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Resident meal request was not found.",
        }),
        requestId: generateRequestId("MLS"),
      };
    }

    if (req.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message:
            "Cross-property access forbidden: this meal request belongs to another property.",
        }),
        requestId: generateRequestId("MLS"),
      };
    }

    if (req.status !== "PENDING_OWNER_REVIEW") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Only pending meal requests can be reviewed (current status: ${req.status}).`,
        }),
        requestId: generateRequestId("MLS"),
      };
    }

    if (input.decision !== "APPROVED" && input.decision !== "REJECTED") {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Decision must be APPROVED or REJECTED.",
        }),
        requestId: generateRequestId("MLS"),
      };
    }

    const nowIso = new Date().toISOString();
    const cleanNote = input.decisionNote?.trim() || undefined;
    const reviewerLabel = caller.actorLabel;

    if (input.decision === "APPROVED") {
      const cfg = resolvePropertyMealConfig(
        caller.orgId,
        property.id,
        caller.actorLabel,
      );
      if (!cfg.mealsServiceEnabled) {
        return {
          success: false,
          error: createApiErrorDetail(409, {
            message: `Cannot approve request because in-house meal service is disabled for ${property.name}.`,
          }),
          requestId: generateRequestId("MLS"),
        };
      }
      if (req.requestType === "ENROLL" && !req.mealPlanId) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message: "Enrollment request has no meal plan ID attached.",
          }),
          requestId: generateRequestId("MLS"),
        };
      }
    }

    // Wrap subscription + resident meal request mutations together atomically!
    const subsSnapshot = snapshotArrayStore(runtimeMealSubscriptions);
    const mrqSnapshot = snapshotArrayStore(runtimeResidentMealRequests);

    try {
      let resultingSub: OwnerMealSubscriptionDto | undefined;
      if (input.decision === "APPROVED") {
        if (req.requestType === "ENROLL") {
          const enrolled = await this.createOwnerMealSubscription({
            propertyId: property.id,
            residentId: req.residentId,
            mealPlanId: req.mealPlanId!,
            startDate: req.preferredStartDate || getTodayIsoDate(),
            notes:
              [req.dietaryPreference, req.reason].filter(Boolean).join(" · ") ||
              cleanNote,
          });
          if (!enrolled.success) {
            subsSnapshot.restore();
            mrqSnapshot.restore();
            return {
              success: false,
              error: enrolled.error,
              requestId: generateRequestId("MLS"),
            };
          }
          resultingSub = enrolled.data;
        } else if (req.requestType === "PAUSE") {
          const activeSub = runtimeMealSubscriptions.find(
            (s) =>
              s.orgId === caller.orgId &&
              s.propertyId === property.id &&
              s.residentId === req.residentId &&
              s.status === "ACTIVE",
          );
          if (!activeSub) {
            return {
              success: false,
              error: createApiErrorDetail(422, {
                message:
                  "No Active meal subscription found for this resident to pause.",
              }),
              requestId: generateRequestId("MLS"),
            };
          }
          const paused = await this.transitionMealSubscription({
            propertyId: property.id,
            subscriptionId: activeSub.id,
            targetStatus: "PAUSED",
            note: cleanNote || req.reason,
          });
          if (!paused.success) {
            subsSnapshot.restore();
            mrqSnapshot.restore();
            return {
              success: false,
              error: paused.error,
              requestId: generateRequestId("MLS"),
            };
          }
          resultingSub = paused.data;
        } else if (req.requestType === "RESUME") {
          const pausedSub = runtimeMealSubscriptions.find(
            (s) =>
              s.orgId === caller.orgId &&
              s.propertyId === property.id &&
              s.residentId === req.residentId &&
              s.status === "PAUSED",
          );
          if (!pausedSub) {
            return {
              success: false,
              error: createApiErrorDetail(422, {
                message:
                  "No Paused meal subscription found for this resident to resume.",
              }),
              requestId: generateRequestId("MLS"),
            };
          }
          const resumed = await this.transitionMealSubscription({
            propertyId: property.id,
            subscriptionId: pausedSub.id,
            targetStatus: "ACTIVE",
            note: cleanNote || req.reason,
          });
          if (!resumed.success) {
            subsSnapshot.restore();
            mrqSnapshot.restore();
            return {
              success: false,
              error: resumed.error,
              requestId: generateRequestId("MLS"),
            };
          }
          resultingSub = resumed.data;
        } else if (req.requestType === "CANCEL") {
          const cancelTarget = runtimeMealSubscriptions.find(
            (s) =>
              s.orgId === caller.orgId &&
              s.propertyId === property.id &&
              s.residentId === req.residentId &&
              (s.status === "ACTIVE" || s.status === "PAUSED"),
          );
          if (!cancelTarget) {
            return {
              success: false,
              error: createApiErrorDetail(422, {
                message:
                  "No Active or Paused meal subscription found for this resident to cancel.",
              }),
              requestId: generateRequestId("MLS"),
            };
          }
          const cancelled = await this.transitionMealSubscription({
            propertyId: property.id,
            subscriptionId: cancelTarget.id,
            targetStatus: "CANCELLED",
            note: cleanNote || req.reason,
          });
          if (!cancelled.success) {
            subsSnapshot.restore();
            mrqSnapshot.restore();
            return {
              success: false,
              error: cancelled.error,
              requestId: generateRequestId("MLS"),
            };
          }
          resultingSub = cancelled.data;
        }
      }

      const liveReq = runtimeResidentMealRequests.find(
        (r) =>
          r.orgId === caller.orgId &&
          r.id === req.id &&
          r.propertyId === property.id,
      )!;
      liveReq.status = input.decision;
      liveReq.reviewedAtIso = nowIso;
      liveReq.reviewedBy = reviewerLabel;
      liveReq.ownerDecisionNote = cleanNote;
      if (resultingSub) {
        liveReq.resultingSubscriptionId = resultingSub.id;
      }

      persistRuntimeResidentRequests();

      const residentSubs = runtimeMealSubscriptions
        .filter(
          (s) =>
            s.orgId === caller.orgId &&
            s.propertyId === property.id &&
            s.residentId === liveReq.residentId,
        )
        .sort((a, b) => b.startDate.localeCompare(a.startDate));
      const currentSub =
        residentSubs.find(
          (s) => s.status === "ACTIVE" || s.status === "PAUSED",
        ) ?? residentSubs[0];

      const viewDto: OwnerResidentMealRequestViewDto = {
        id: liveReq.id,
        requestReference: liveReq.requestReference,
        orgId: liveReq.orgId,
        residentId: liveReq.residentId,
        residentReference: liveReq.residentReference,
        residentName: liveReq.residentName,
        propertyId: liveReq.propertyId,
        propertyName: property.name,
        requestType: liveReq.requestType,
        mealPlanId: liveReq.mealPlanId,
        mealPlanName: liveReq.mealPlanName,
        preferredStartDate: liveReq.preferredStartDate,
        dietaryPreference: liveReq.dietaryPreference,
        reason: liveReq.reason,
        currentSubscriptionStatus: currentSub ? currentSub.status : "NONE",
        currentSubscriptionPlanName: currentSub?.mealPlanName,
        status: liveReq.status,
        createdAtIso: liveReq.createdAtIso,
        reviewedAtIso: liveReq.reviewedAtIso,
        reviewedBy: liveReq.reviewedBy,
        ownerDecisionNote: liveReq.ownerDecisionNote,
        resultingSubscriptionId: liveReq.resultingSubscriptionId,
        isDemoMock: true,
      };

      if (input.idempotencyKey) {
        mealReviewIdempotency.set(
          caller,
          "reviewResidentMealRequest",
          scopeKey,
          input.idempotencyKey,
          viewDto,
        );
      }

      return buildSuccess(viewDto, { propertyId: property.id, orgId: caller.orgId });
    } catch {
      subsSnapshot.restore();
      mrqSnapshot.restore();
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Resident meal request review failed and was rolled back atomically across requests and subscriptions.",
        }),
        requestId: generateRequestId("MLS"),
      };
    }
  }
}
