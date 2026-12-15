import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { emailSchema, indianPhoneSchema } from "@/lib/validations/common";
import { MOCK_FEATURED_PROPERTIES } from "@/mock/data/public/featured-properties";
import { MOCK_DYNAMIC_MASTER_CATEGORIES, MOCK_MASTERS } from "@/mock/data/seed";
import {
  hydrateRuntimeStore,
  persistRuntimeMeals,
  persistRuntimeSettings,
  runtimeExpenses,
  runtimeGeneralPreferences,
  runtimeInventoryItems,
  runtimeMasters,
  runtimeMealAttendance,
  runtimeMealPlans,
  runtimeMealSchedules,
  runtimeNotificationPreferences,
  runtimeOperationalSettings,
  runtimePayments,
  runtimeProperties,
  runtimePropertyMealConfigs,
  runtimePropertySettings,
  runtimeRooms,
  runtimeServiceRequests,
  runtimeSettingsAuditLog,
  runtimeStaff,
} from "@/mock/repositories/booking-inventory-store";
import type { ISettingsRepository } from "@/mock/repositories/interfaces";
import type { ApiResponse } from "@/types/api";
import type {
  DeleteDynamicMasterOptionInput,
  DynamicMasterOptionDto,
  OwnerDynamicMasterRecordDto,
  OwnerGeneralPreferencesDto,
  OwnerNotificationPreferencesDto,
  OwnerOperationalSettingsDto,
  OwnerPropertySettingsDto,
  OwnerSettingsAuditEntryDto,
  OwnerSettingsWorkspaceDto,
  SaveDynamicMasterOptionInput,
  SaveOwnerGeneralPreferencesInput,
  SaveOwnerNotificationPreferencesInput,
  SaveOwnerOperationalSettingsInput,
  SaveOwnerPropertySettingsInput,
} from "@/types/entities";

const processedPropMutations = new Map<string, OwnerPropertySettingsDto>();
const processedGeneralMutations = new Map<string, OwnerGeneralPreferencesDto>();
const processedOpMutations = new Map<string, OwnerOperationalSettingsDto>();
const processedNotifMutations = new Map<
  string,
  OwnerNotificationPreferencesDto
>();
const processedMasterMutations = new Map<string, DynamicMasterOptionDto>();

const OWNER_ACTOR = "Vikram Chatterjee (Owner · Demo)";
const SEED_MASTER_IDS = new Set(MOCK_MASTERS.map((m) => m.id));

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
    requestId: generateRequestId("SET"),
  };
}

function appendAudit(
  entry: Omit<OwnerSettingsAuditEntryDto, "id" | "timestampIso" | "actorLabel" | "isDemoMock">,
): void {
  runtimeSettingsAuditLog.unshift({
    id: `set_aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ...entry,
    timestampIso: new Date().toISOString(),
    actorLabel: OWNER_ACTOR,
    isDemoMock: true,
  });
}

function computeMasterReferences(item: DynamicMasterOptionDto): {
  count: number;
  summary: string;
} {
  let count = 0;
  let source = "master options";
  if (item.group === "ROOM_CATEGORY") {
    count = runtimeRooms.filter((r) => r.categoryCode === item.code).length;
    source = "rooms";
  } else if (item.group === "ROOM_TYPE") {
    count = runtimeRooms.filter(
      (r) => (r.roomTypeCode ?? "STANDARD") === item.code,
    ).length;
    source = "rooms";
  } else if (item.group === "COOLING_TYPE") {
    count = runtimeRooms.filter((r) => r.coolingCode === item.code).length;
    source = "rooms";
  } else if (item.group === "BED_TYPE") {
    count = runtimeRooms
      .flatMap((r) => r.beds)
      .filter((b) =>
        item.code === "BUNK_BED"
          ? b.bedTypeLabel.toLowerCase().includes("bunk")
          : !b.bedTypeLabel.toLowerCase().includes("bunk"),
      ).length;
    source = "beds";
  } else if (item.group === "AMENITY") {
    const roomRefs = runtimeRooms.filter((r) =>
      r.amenityCodes.includes(item.code),
    ).length;
    const pubRefs = MOCK_FEATURED_PROPERTIES.filter((p) =>
      p.amenityCodes.includes(item.code),
    ).length;
    count = roomRefs + pubRefs;
    source = "rooms & listings";
  } else if (item.group === "MEAL_SLOT") {
    count =
      runtimeMealSchedules.filter((s) => s.slotCode === item.code).length +
      runtimeMealPlans.filter((p) =>
        p.includedSlots.includes(
          item.code as "BREAKFAST" | "LUNCH" | "SNACKS" | "DINNER",
        ),
      ).length +
      runtimeMealAttendance.filter((a) => a.slotCode === item.code).length;
    source = "meal schedules, plans & logs";
  } else if (item.group === "ACCOMMODATION_TYPE") {
    count =
      runtimePropertySettings.filter((p) => p.accommodationType === item.code)
        .length +
      MOCK_FEATURED_PROPERTIES.filter((p) => p.accommodationType === item.code)
        .length;
    source = "properties";
  } else if (item.group === "STAFF_ROLE") {
    count = runtimeStaff.filter((s) => s.roleCode === item.code).length;
    source = "staff records";
  } else if (item.group === "SERVICE_CATEGORY") {
    count = runtimeServiceRequests.filter(
      (sr) => sr.categoryCode === item.code,
    ).length;
    source = "service requests";
  } else if (item.group === "INVENTORY_CATEGORY") {
    count = runtimeInventoryItems.filter(
      (it) => it.categoryCode === item.code,
    ).length;
    source = "inventory items";
  } else if (item.group === "PAYMENT_MODE") {
    count =
      runtimePayments.filter((p) => p.paymentModeCode === item.code).length +
      runtimeExpenses.filter((e) => e.paymentModeCode === item.code).length;
    source = "finance receipts & expenses";
  } else if (item.group === "PAYMENT_CATEGORY") {
    count = runtimePayments.filter((p) => p.categoryCode === item.code).length;
    source = "payment receipts";
  } else if (item.group === "EXPENSE_CATEGORY") {
    count = runtimeExpenses.filter((e) => e.categoryCode === item.code).length;
    source = "expense entries";
  }

  return {
    count,
    summary:
      count > 0
        ? `Referenced in ${count} existing ${source}`
        : "No active operational references",
  };
}

export class MockSettingsRepository implements ISettingsRepository {
  async getOwnerSettingsWorkspace(
    propertyId: string,
  ): Promise<ApiResponse<OwnerSettingsWorkspaceDto>> {
    hydrateRuntimeStore();

    const property = runtimeProperties.find((p) => p.id === propertyId);
    const propertySettings = runtimePropertySettings.find(
      (s) => s.propertyId === propertyId,
    );
    const opSettings = runtimeOperationalSettings.find(
      (s) => s.propertyId === propertyId,
    );
    if (!property || !propertySettings || !opSettings) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Selected property settings could not be found.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    // Always project canonical mealsServiceEnabled & mealPolicyNote from runtimePropertyMealConfigs
    const liveMealCfg = runtimePropertyMealConfigs.find(
      (c) => c.propertyId === propertyId,
    );
    if (liveMealCfg) {
      opSettings.mealsServiceEnabled = liveMealCfg.mealsServiceEnabled;
      opSettings.mealPolicyNote = liveMealCfg.mealPolicyNote;
    }

    const masters: OwnerDynamicMasterRecordDto[] = [...runtimeMasters]
      .sort((a, b) =>
        a.group === b.group
          ? a.sortOrder - b.sortOrder
          : a.group.localeCompare(b.group),
      )
      .map((item) => {
        const ref = computeMasterReferences(item);
        return {
          ...cloneData(item),
          referenceCount: ref.count,
          referenceSummary: ref.summary,
          isSeedDefault: SEED_MASTER_IDS.has(item.id),
        };
      });

    const masterCategories = [...MOCK_DYNAMIC_MASTER_CATEGORIES]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((cat) => cloneData(cat));

    const scopedAudit = runtimeSettingsAuditLog.filter(
      (a) => a.scope !== "PROPERTY" || a.propertyId === propertyId,
    );

    return buildSuccess(
      {
        property,
        propertySettings,
        generalPreferences: runtimeGeneralPreferences,
        operationalSettings: opSettings,
        notificationPreferences: runtimeNotificationPreferences,
        masterCategories,
        masters,
        auditHistory: scopedAudit,
      },
      { propertyId: property.id },
    );
  }

  async savePropertySettings(
    input: SaveOwnerPropertySettingsInput,
  ): Promise<ApiResponse<OwnerPropertySettingsDto>> {
    hydrateRuntimeStore();

    if (input.idempotencyKey && processedPropMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedPropMutations.get(input.idempotencyKey)!, {
        propertyId: input.propertyId,
        idempotentReplay: true,
      });
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated server error while saving Property Settings. Your changes were preserved—please retry.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const property = runtimeProperties.find((p) => p.id === input.propertyId);
    const settings = runtimePropertySettings.find(
      (s) => s.propertyId === input.propertyId,
    );
    if (!property || !settings) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Selected property settings could not be found.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const name = input.name.trim();
    const locality = input.locality.trim();
    const city = input.city.trim();
    const addressLine = input.addressLine.trim();
    const shortDescription = input.shortDescription.trim();
    const phone = input.contactPhone.trim();
    const email = input.contactEmail.trim();

    if (!name || !locality || !city || !addressLine || shortDescription.length < 15) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message:
            "Property name, locality, city, address, and description (15+ chars) are required.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (!indianPhoneSchema.safeParse(phone).success) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Enter a valid 10-digit Indian mobile number.",
          fieldErrors: {
            contactPhone: ["Enter a valid 10-digit Indian mobile number."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (!emailSchema.safeParse(email).success) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Enter a valid contact email address.",
          fieldErrors: {
            contactEmail: ["Enter a valid email address."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const changes: string[] = [];
    if (settings.name !== name)
      changes.push(`Name (${settings.name} → ${name})`);
    if (settings.locality !== locality)
      changes.push(`Locality (${settings.locality} → ${locality})`);
    if (settings.accommodationType !== input.accommodationType)
      changes.push(
        `Accommodation (${settings.accommodationType} → ${input.accommodationType})`,
      );
    if (settings.operatingStatus !== input.operatingStatus)
      changes.push(
        `Status (${settings.operatingStatus} → ${input.operatingStatus})`,
      );
    if (settings.published !== input.published)
      changes.push(
        `Visibility (${settings.published ? "Published" : "Hidden"} → ${input.published ? "Published" : "Hidden"})`,
      );
    if (settings.contactPhone !== phone || settings.contactEmail !== email)
      changes.push("Updated property contact details");

    const nowIso = new Date().toISOString();
    settings.name = name;
    settings.propertyTypeCode = input.propertyTypeCode;
    settings.accommodationType = input.accommodationType;
    settings.locality = locality;
    settings.city = city;
    settings.addressLine = addressLine;
    settings.contactPhone = phone;
    settings.contactEmail = email;
    settings.shortDescription = shortDescription;
    settings.operatingStatus = input.operatingStatus;
    settings.published = input.published;
    settings.updatedAtIso = nowIso;
    settings.updatedBy = OWNER_ACTOR;

    // Synchronize safe summary metadata cleanly (never alters rooms/beds/bookings/residents/finance)
    property.name = name;
    property.locality = locality;
    property.city = city;
    property.propertyTypeCode = input.propertyTypeCode;
    property.status = input.operatingStatus;
    property.published = input.published;

    appendAudit({
      scope: "PROPERTY",
      propertyId: property.id,
      propertyCode: property.code,
      categoryLabel: "Property Settings",
      settingChanged:
        changes.length > 0 ? changes.join("; ") : "Property profile reviewed",
      previousValue: property.code,
      newValue: `${name} (${input.operatingStatus})`,
      reason: input.reason?.trim() || undefined,
    });

    persistRuntimeSettings();
    if (input.idempotencyKey) {
      processedPropMutations.set(input.idempotencyKey, cloneData(settings));
    }

    return buildSuccess(settings, { propertyId: property.id });
  }

  async saveGeneralPreferences(
    input: SaveOwnerGeneralPreferencesInput,
  ): Promise<ApiResponse<OwnerGeneralPreferencesDto>> {
    hydrateRuntimeStore();

    if (
      input.idempotencyKey &&
      processedGeneralMutations.has(input.idempotencyKey)
    ) {
      return buildSuccess(processedGeneralMutations.get(input.idempotencyKey)!, {
        idempotentReplay: true,
      });
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated server error while saving General Preferences. Your selections were preserved—please retry.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const prevSummary = `${runtimeGeneralPreferences.dateFormat} / ${runtimeGeneralPreferences.currencyDisplay} / ${runtimeGeneralPreferences.defaultReportPeriod}`;
    const nowIso = new Date().toISOString();

    runtimeGeneralPreferences.defaultReportPeriod = input.defaultReportPeriod;
    runtimeGeneralPreferences.dateFormat = input.dateFormat;
    runtimeGeneralPreferences.currencyDisplay = input.currencyDisplay;
    runtimeGeneralPreferences.defaultTablePageSize = input.defaultTablePageSize;
    runtimeGeneralPreferences.compactTables = input.compactTables;
    runtimeGeneralPreferences.showDemoBadges = input.showDemoBadges;
    runtimeGeneralPreferences.updatedAtIso = nowIso;
    runtimeGeneralPreferences.updatedBy = OWNER_ACTOR;

    appendAudit({
      scope: "PREFERENCES",
      categoryLabel: "General Preferences",
      settingChanged: "Display & default reporting preferences",
      previousValue: prevSummary,
      newValue: `${input.dateFormat} / ${input.currencyDisplay} / ${input.defaultReportPeriod}`,
    });

    persistRuntimeSettings();
    if (input.idempotencyKey) {
      processedGeneralMutations.set(
        input.idempotencyKey,
        cloneData(runtimeGeneralPreferences),
      );
    }

    return buildSuccess(runtimeGeneralPreferences);
  }

  async saveOperationalSettings(
    input: SaveOwnerOperationalSettingsInput,
  ): Promise<ApiResponse<OwnerOperationalSettingsDto>> {
    hydrateRuntimeStore();

    if (input.idempotencyKey && processedOpMutations.has(input.idempotencyKey)) {
      return buildSuccess(processedOpMutations.get(input.idempotencyKey)!, {
        propertyId: input.propertyId,
        idempotentReplay: true,
      });
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated server error while saving Operational Settings. Your inputs were preserved—please retry.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const property = runtimeProperties.find((p) => p.id === input.propertyId);
    const op = runtimeOperationalSettings.find(
      (s) => s.propertyId === input.propertyId,
    );
    if (!property || !op) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Operational settings could not be found for this property.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (
      input.defaultBillingDay < 1 ||
      input.defaultBillingDay > 28 ||
      input.serviceRequestSlaDays < 1 ||
      input.serviceRequestSlaDays > 14
    ) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message:
            "Billing day must be 1–28 and service request SLA must be 1–14 days.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const prevMealState = op.mealsServiceEnabled ? "Enabled" : "Disabled";
    const nowIso = new Date().toISOString();

    op.mealsServiceEnabled = input.mealsServiceEnabled;
    op.mealPolicyNote = input.mealPolicyNote.trim() || op.mealPolicyNote;
    op.defaultBillingDay = input.defaultBillingDay;
    op.defaultNoticePeriodDays = input.defaultNoticePeriodDays;
    op.requireNoticeBeforeCheckout = input.requireNoticeBeforeCheckout;
    op.allowPublicVisitRequests = input.allowPublicVisitRequests;
    op.serviceRequestSlaDays = input.serviceRequestSlaDays;
    op.updatedAtIso = nowIso;
    op.updatedBy = OWNER_ACTOR;

    // Single Source of Truth synchronization with Meals module & public /menu
    let mealCfg = runtimePropertyMealConfigs.find(
      (c) => c.propertyId === property.id,
    );
    if (!mealCfg) {
      mealCfg = {
        propertyId: property.id,
        mealsServiceEnabled: input.mealsServiceEnabled,
        mealPolicyNote: op.mealPolicyNote,
        updatedAtIso: nowIso,
        updatedBy: OWNER_ACTOR,
        isDemoMock: true,
      };
      runtimePropertyMealConfigs.push(mealCfg);
    } else {
      mealCfg.mealsServiceEnabled = input.mealsServiceEnabled;
      mealCfg.mealPolicyNote = op.mealPolicyNote;
      mealCfg.updatedAtIso = nowIso;
      mealCfg.updatedBy = OWNER_ACTOR;
    }

    appendAudit({
      scope: "PROPERTY",
      propertyId: property.id,
      propertyCode: property.code,
      categoryLabel: "Operational Settings",
      settingChanged: `Meals: ${input.mealsServiceEnabled ? "Enabled" : "Disabled"}, Billing day ${input.defaultBillingDay}, Notice ${input.defaultNoticePeriodDays}d, SLA ${input.serviceRequestSlaDays}d`,
      previousValue: `Meals ${prevMealState}`,
      newValue: `Meals ${input.mealsServiceEnabled ? "Enabled" : "Disabled"}`,
      reason: input.reason?.trim() || undefined,
    });

    persistRuntimeMeals();
    persistRuntimeSettings();

    if (input.idempotencyKey) {
      processedOpMutations.set(input.idempotencyKey, cloneData(op));
    }

    return buildSuccess(op, { propertyId: property.id });
  }

  async saveNotificationPreferences(
    input: SaveOwnerNotificationPreferencesInput,
  ): Promise<ApiResponse<OwnerNotificationPreferencesDto>> {
    hydrateRuntimeStore();

    if (
      input.idempotencyKey &&
      processedNotifMutations.has(input.idempotencyKey)
    ) {
      return buildSuccess(processedNotifMutations.get(input.idempotencyKey)!, {
        idempotentReplay: true,
      });
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated server error while saving Notification Preferences. Your toggles were preserved—please retry.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const nowIso = new Date().toISOString();
    runtimeNotificationPreferences.bookingAlerts = input.bookingAlerts;
    runtimeNotificationPreferences.paymentAlerts = input.paymentAlerts;
    runtimeNotificationPreferences.serviceRequestAlerts =
      input.serviceRequestAlerts;
    runtimeNotificationPreferences.lowStockAlerts = input.lowStockAlerts;
    runtimeNotificationPreferences.mealAlerts = input.mealAlerts;
    runtimeNotificationPreferences.updatedAtIso = nowIso;
    runtimeNotificationPreferences.updatedBy = OWNER_ACTOR;

    const activeCount = [
      input.bookingAlerts,
      input.paymentAlerts,
      input.serviceRequestAlerts,
      input.lowStockAlerts,
      input.mealAlerts,
    ].filter(Boolean).length;

    appendAudit({
      scope: "PREFERENCES",
      categoryLabel: "Notification Preferences",
      settingChanged: "Demo alert channel toggles (no external delivery wired)",
      previousValue: "Previous demo alert state",
      newValue: `${activeCount} of 5 alert topics enabled (demo-only)`,
    });

    persistRuntimeSettings();
    if (input.idempotencyKey) {
      processedNotifMutations.set(
        input.idempotencyKey,
        cloneData(runtimeNotificationPreferences),
      );
    }

    return buildSuccess(runtimeNotificationPreferences);
  }

  async saveDynamicMasterOption(
    input: SaveDynamicMasterOptionInput,
  ): Promise<ApiResponse<DynamicMasterOptionDto>> {
    hydrateRuntimeStore();

    if (
      input.idempotencyKey &&
      processedMasterMutations.has(input.idempotencyKey)
    ) {
      return buildSuccess(
        processedMasterMutations.get(input.idempotencyKey)!,
        { idempotentReplay: true },
      );
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated server error while saving Dynamic Master option. Your inputs were preserved—please retry.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const cleanCode = input.code.trim().toUpperCase();
    const cleanLabel = input.label.trim();
    if (!/^[A-Z0-9_]{2,40}$/.test(cleanCode) || !cleanLabel) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message:
            "Master code (2–40 uppercase characters/digits/_) and display label are required.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const duplicate = runtimeMasters.find(
      (m) =>
        m.group === input.group &&
        m.id !== input.masterId &&
        (m.code.toUpperCase() === cleanCode ||
          m.label.trim().toLowerCase() === cleanLabel.toLowerCase()),
    );
    if (duplicate) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Duplicate master value in ${input.group}: "${duplicate.label}" (${duplicate.code}) already exists.`,
          fieldErrors: {
            label: ["Code and display label must be unique inside this category."],
          },
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    let saved: DynamicMasterOptionDto;
    if (input.masterId) {
      const existing = runtimeMasters.find((m) => m.id === input.masterId);
      if (!existing) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message: "Master value could not be found.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      if (existing.code !== cleanCode) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message: `Master code "${existing.code}" is immutable once created to preserve references across modules.`,
            fieldErrors: {
              code: ["Code cannot be altered after creation."],
            },
          }),
          requestId: generateRequestId("ERR"),
        };
      }

      const prevState = `${existing.label} (${existing.isActive ? "Active" : "Inactive"})`;
      existing.label = cleanLabel;
      existing.sortOrder = input.sortOrder;
      existing.isActive = input.isActive;
      saved = existing;

      appendAudit({
        scope: "GLOBAL",
        categoryLabel: "Dynamic Masters",
        settingChanged: `${existing.group} · ${existing.code}`,
        previousValue: prevState,
        newValue: `${cleanLabel} (${input.isActive ? "Active" : "Inactive"})`,
        reason: input.reason?.trim() || undefined,
      });
    } else {
      saved = {
        id: `mst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        orgId: "org_sunrise_01",
        group: input.group,
        code: cleanCode,
        label: cleanLabel,
        sortOrder: input.sortOrder,
        isActive: input.isActive,
      };
      runtimeMasters.push(saved);

      appendAudit({
        scope: "GLOBAL",
        categoryLabel: "Dynamic Masters",
        settingChanged: `Added ${saved.group} · ${saved.code}`,
        previousValue: "None",
        newValue: `${saved.label} (${saved.isActive ? "Active" : "Inactive"})`,
        reason: input.reason?.trim() || undefined,
      });
    }

    persistRuntimeSettings();
    if (input.idempotencyKey) {
      processedMasterMutations.set(input.idempotencyKey, cloneData(saved));
    }

    return buildSuccess(saved);
  }

  async deleteDynamicMasterOption(
    input: DeleteDynamicMasterOptionInput,
  ): Promise<ApiResponse<{ deletedId: string }>> {
    hydrateRuntimeStore();

    const idx = runtimeMasters.findIndex((m) => m.id === input.masterId);
    if (idx === -1) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Master value could not be found.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const target = runtimeMasters[idx];
    const refs = computeMasterReferences(target);
    if (SEED_MASTER_IDS.has(target.id) || refs.count > 0) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message:
            refs.count > 0
              ? `Cannot delete "${target.label}" (${target.code}) because it is referenced in ${refs.count} existing record(s). Deactivate it instead so historical records stay readable.`
              : `Seeded master "${target.label}" (${target.code}) cannot be physically deleted. Deactivate it instead if no longer needed.`,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    runtimeMasters.splice(idx, 1);
    appendAudit({
      scope: "GLOBAL",
      categoryLabel: "Dynamic Masters",
      settingChanged: `Deleted unreferenced custom value ${target.group} · ${target.code}`,
      previousValue: target.label,
      newValue: "Removed",
      reason: input.reason?.trim() || undefined,
    });

    persistRuntimeSettings();
    return buildSuccess({ deletedId: target.id });
  }
}
