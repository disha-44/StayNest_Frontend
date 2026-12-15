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
import { MOCK_PROPERTIES } from "@/mock/data/seed";
import {
  hydrateRuntimeStore,
  persistRuntimeMeals,
  runtimeMasters,
  runtimeMealAttendance,
  runtimeMealPlans,
  runtimeMealSchedules,
  runtimeMealSubscriptions,
  runtimePropertyMealConfigs,
  runtimeResidents,
} from "@/mock/repositories/booking-inventory-store";
import type { IMealsRepository } from "@/mock/repositories/interfaces";
import type { ApiResponse } from "@/types/api";
import type {
  CreateOwnerMealSubscriptionInput,
  DynamicMasterOptionDto,
  MealResidentOptionDto,
  MealSlotCode,
  MealSubscriptionStatus,
  OwnerMealAttendanceDto,
  OwnerMealPlanDto,
  OwnerMealScheduleEntryDto,
  OwnerMealsQueryParams,
  OwnerMealSubscriptionDto,
  OwnerMealsWorkspaceResultDto,
  OwnerPropertyMealConfigDto,
  RecordMealAttendanceInput,
  SaveMealScheduleEntryInput,
  SaveOwnerMealPlanInput,
  TransitionMealSubscriptionInput,
  UpdatePropertyMealConfigInput,
} from "@/types/entities";

const processedScheduleMutations = new Map<string, OwnerMealScheduleEntryDto>();
const processedPlanMutations = new Map<string, OwnerMealPlanDto>();
const processedSubMutations = new Map<string, OwnerMealSubscriptionDto>();
const processedAttendanceMutations = new Map<string, OwnerMealAttendanceDto>();

const OWNER_ACTOR = "Vikram Chatterjee (Owner)";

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

function getActiveMealSlotMasters(): DynamicMasterOptionDto[] {
  return runtimeMasters.filter(
    (m) => m.group === "MEAL_SLOT" && m.isActive,
  ).sort((a, b) => a.sortOrder - b.sortOrder);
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
  propertyId: string,
): OwnerPropertyMealConfigDto {
  const existing = runtimePropertyMealConfigs.find(
    (c) => c.propertyId === propertyId,
  );
  if (existing) return existing;
  return {
    propertyId,
    mealsServiceEnabled: false,
    mealPolicyNote: "No meal service configured for this property.",
    updatedAtIso: new Date().toISOString(),
    updatedBy: OWNER_ACTOR,
    isDemoMock: true,
  };
}

function buildEligibleResidents(
  propertyId: string,
  includeReserved: boolean,
): MealResidentOptionDto[] {
  return runtimeResidents
    .filter(
      (res) =>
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

    const config = cloneData(resolvePropertyMealConfig(property.id));
    const slotOptions = getActiveMealSlotMasters();
    const todayIso = getTodayIsoDate();

    const propertySchedules = runtimeMealSchedules.filter(
      (s) => s.propertyId === property.id,
    );
    const propertyPlans = runtimeMealPlans.filter(
      (p) => p.propertyId === property.id,
    );
    const propertySubscriptions = runtimeMealSubscriptions.filter(
      (s) => s.propertyId === property.id,
    );
    const propertyAttendance = runtimeMealAttendance.filter(
      (a) => a.propertyId === property.id,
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

    let filteredSubs = cloneData(propertySubscriptions);
    if (params.subscriptionSearch?.trim()) {
      const q = params.subscriptionSearch.trim().toLowerCase();
      filteredSubs = filteredSubs.filter(
        (sub) =>
          sub.subscriptionReference.toLowerCase().includes(q) ||
          sub.residentName.toLowerCase().includes(q) ||
          sub.residentReference.toLowerCase().includes(q) ||
          sub.mealPlanName.toLowerCase().includes(q),
      );
    }
    if (params.subscriptionStatus && params.subscriptionStatus !== "ALL") {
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
        eligibleResidents: buildEligibleResidents(property.id, true),
        attendanceResidents: buildEligibleResidents(property.id, false),
      },
      { propertyId: property.id },
    );
  }

  async updatePropertyMealConfig(
    input: UpdatePropertyMealConfigInput,
  ): Promise<ApiResponse<OwnerPropertyMealConfigDto>> {
    hydrateRuntimeStore();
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

    const nowIso = new Date().toISOString();
    let cfg = runtimePropertyMealConfigs.find(
      (c) => c.propertyId === property.id,
    );
    if (!cfg) {
      cfg = {
        propertyId: property.id,
        mealsServiceEnabled: input.mealsServiceEnabled,
        mealPolicyNote: input.mealPolicyNote.trim(),
        updatedAtIso: nowIso,
        updatedBy: OWNER_ACTOR,
        isDemoMock: true,
      };
      runtimePropertyMealConfigs.push(cfg);
    } else {
      cfg.mealsServiceEnabled = input.mealsServiceEnabled;
      cfg.mealPolicyNote =
        input.mealPolicyNote.trim() || cfg.mealPolicyNote;
      cfg.updatedAtIso = nowIso;
      cfg.updatedBy = OWNER_ACTOR;
    }

    persistRuntimeMeals();
    return buildSuccess(cfg, { propertyId: property.id });
  }

  async saveMealScheduleEntry(
    input: SaveMealScheduleEntryInput,
  ): Promise<ApiResponse<OwnerMealScheduleEntryDto>> {
    hydrateRuntimeStore();

    if (
      input.idempotencyKey &&
      processedScheduleMutations.has(input.idempotencyKey)
    ) {
      return buildSuccess(
        processedScheduleMutations.get(input.idempotencyKey)!,
        { propertyId: input.propertyId, idempotentReplay: true },
      );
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

    const cfg = resolvePropertyMealConfig(property.id);
    if (!cfg.mealsServiceEnabled) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Meal service is currently disabled for ${property.name}. Enable meal service before creating or editing menus.`,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const slotMaster = getActiveMealSlotMasters().find(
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

    const duplicate = runtimeMealSchedules.find(
      (s) =>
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

    let saved: OwnerMealScheduleEntryDto;
    if (input.scheduleId) {
      const existing = runtimeMealSchedules.find(
        (s) => s.id === input.scheduleId && s.propertyId === property.id,
      );
      if (!existing) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message: "Menu schedule entry could not be found in this property.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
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
          runtimeMealSchedules.map((s) => s.scheduleReference),
          "MSCH",
        ),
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
    if (input.idempotencyKey) {
      processedScheduleMutations.set(input.idempotencyKey, cloneData(saved));
    }

    return buildSuccess(saved, { propertyId: property.id });
  }

  async saveOwnerMealPlan(
    input: SaveOwnerMealPlanInput,
  ): Promise<ApiResponse<OwnerMealPlanDto>> {
    hydrateRuntimeStore();

    if (input.idempotencyKey && processedPlanMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedPlanMutations.get(input.idempotencyKey)!, {
        propertyId: input.propertyId,
        idempotentReplay: true,
      });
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

    const cfg = resolvePropertyMealConfig(property.id);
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
      getActiveMealSlotMasters().map((s) => s.code),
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

    const duplicateName = runtimeMealPlans.find(
      (p) =>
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
    let saved: OwnerMealPlanDto;
    if (input.planId) {
      const existing = runtimeMealPlans.find(
        (p) => p.id === input.planId && p.propertyId === property.id,
      );
      if (!existing) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message: "Meal plan could not be found in this property.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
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
          runtimeMealPlans.map((p) => p.planReference),
          "MLP",
        ),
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
    if (input.idempotencyKey) {
      processedPlanMutations.set(input.idempotencyKey, cloneData(saved));
    }

    return buildSuccess(saved, { propertyId: property.id });
  }

  async createOwnerMealSubscription(
    input: CreateOwnerMealSubscriptionInput,
  ): Promise<ApiResponse<OwnerMealSubscriptionDto>> {
    hydrateRuntimeStore();

    if (input.idempotencyKey && processedSubMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedSubMutations.get(input.idempotencyKey)!, {
        propertyId: input.propertyId,
        idempotentReplay: true,
      });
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

    const cfg = resolvePropertyMealConfig(property.id);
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
      (r) => r.id === input.residentId && r.propertyId === property.id,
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
      (p) => p.id === input.mealPlanId && p.propertyId === property.id,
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
        runtimeMealSubscriptions.map((s) => s.subscriptionReference),
        "MSUB",
      ),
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
          actorLabel: OWNER_ACTOR,
        },
      ],
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      isDemoMock: true,
    };

    runtimeMealSubscriptions.unshift(created);
    persistRuntimeMeals();

    if (input.idempotencyKey) {
      processedSubMutations.set(input.idempotencyKey, cloneData(created));
    }

    return buildSuccess(created, { propertyId: property.id });
  }

  async transitionMealSubscription(
    input: TransitionMealSubscriptionInput,
  ): Promise<ApiResponse<OwnerMealSubscriptionDto>> {
    hydrateRuntimeStore();

    if (input.idempotencyKey && processedSubMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedSubMutations.get(input.idempotencyKey)!, {
        propertyId: input.propertyId,
        idempotentReplay: true,
      });
    }

    const sub = runtimeMealSubscriptions.find(
      (s) => s.id === input.subscriptionId && s.propertyId === input.propertyId,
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

    // Plan switch while subscription is ACTIVE or PAUSED
    if (input.newMealPlanId && input.newMealPlanId !== sub.mealPlanId) {
      const nextPlan = runtimeMealPlans.find(
        (p) => p.id === input.newMealPlanId && p.propertyId === sub.propertyId,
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
      const prevName = sub.mealPlanName;
      sub.mealPlanId = nextPlan.id;
      sub.mealPlanReference = nextPlan.planReference;
      sub.mealPlanName = nextPlan.name;
      sub.planPrice = nextPlan.monthlyPrice;
      sub.billingInterval = nextPlan.billingInterval;
      notesParts.push(`Changed plan from ${prevName} to ${nextPlan.name}`);
    }

    if (input.endDate !== undefined) {
      const cleanEnd = input.endDate.trim();
      if (cleanEnd) {
        if (!isValidCalendarIsoDate(cleanEnd) || cleanEnd < sub.startDate) {
          return {
            success: false,
            error: createApiErrorDetail(422, {
              message: "Subscription end date must be valid and on or after start date.",
            }),
            requestId: generateRequestId("ERR"),
          };
        }
        sub.endDate = cleanEnd;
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
      sub.status = nextStatus;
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

    sub.updatedAtIso = nowIso;
    sub.activityLog.push({
      id: generateId("msub_act"),
      action: notesParts.join(" · "),
      fromStatus: prevStatus !== nextStatus ? prevStatus : undefined,
      toStatus: prevStatus !== nextStatus ? nextStatus : undefined,
      note: input.note?.trim() || undefined,
      timestampIso: nowIso,
      actorLabel: OWNER_ACTOR,
    });

    persistRuntimeMeals();
    if (input.idempotencyKey) {
      processedSubMutations.set(input.idempotencyKey, cloneData(sub));
    }

    return buildSuccess(sub, { propertyId: sub.propertyId });
  }

  async recordMealAttendance(
    input: RecordMealAttendanceInput,
  ): Promise<ApiResponse<OwnerMealAttendanceDto>> {
    hydrateRuntimeStore();

    if (
      input.idempotencyKey &&
      processedAttendanceMutations.has(input.idempotencyKey)
    ) {
      return buildSuccess(
        processedAttendanceMutations.get(input.idempotencyKey)!,
        { propertyId: input.propertyId, idempotentReplay: true },
      );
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

    const cfg = resolvePropertyMealConfig(property.id);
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

    const slotMaster = getActiveMealSlotMasters().find(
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
      (r) => r.id === input.residentId && r.propertyId === property.id,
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

    // Optional reference link ONLY if an ACTIVE subscription exists (does NOT require subscription & never derives attendance automatically)
    const activeSub = runtimeMealSubscriptions.find(
      (s) =>
        s.propertyId === property.id &&
        s.residentId === resident.id &&
        s.status === "ACTIVE",
    );

    const nowIso = new Date().toISOString();
    const created: OwnerMealAttendanceDto = {
      id: generateId("matt"),
      attendanceReference: nextSequenceRef(
        runtimeMealAttendance.map((a) => a.attendanceReference),
        "MATT",
      ),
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
      recordedBy: OWNER_ACTOR,
      isDemoMock: true,
    };

    runtimeMealAttendance.unshift(created);
    persistRuntimeMeals();

    if (input.idempotencyKey) {
      processedAttendanceMutations.set(input.idempotencyKey, cloneData(created));
    }

    return buildSuccess(created, { propertyId: property.id });
  }
}
