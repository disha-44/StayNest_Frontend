import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { emailSchema, indianPhoneSchema } from "@/lib/validations/common";
import { MOCK_FEATURED_PROPERTIES } from "@/mock/data/public/featured-properties";
import { MOCK_DYNAMIC_MASTER_CATEGORIES, MOCK_MASTERS } from "@/mock/data/seed";
import {
  ensureGeneralPreferencesForOrg,
  ensureNotificationPreferencesForOrg,
  getGeneralPreferencesForOrg,
  getNotificationPreferencesForOrg,
  hydrateRuntimeStore,
  persistRuntimeMeals,
  persistRuntimeSettings,
  runtimeExpenses,
  runtimeGeneralPreferencesByOrg,
  runtimeInventoryItems,
  runtimeMasters,
  runtimeMealAttendance,
  runtimeMealPlans,
  runtimeMealSchedules,
  runtimeNotificationPreferencesByOrg,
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
import {
  executeWithStoreRollback,
  snapshotArrayStore,
  snapshotRecordStore,
  TenantIdempotencyCache,
} from "@/mock/repositories/repository-utils";
import {
  assertSameOrg,
  hasCallerPermission,
  OWNER_ADMIN_PORTAL_ROLES,
  requireOwnerOrStaffAccess,
  type VerifiedCallerContext,
} from "@/mock/repositories/tenant-context";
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

const propMutationsCache = new TenantIdempotencyCache<OwnerPropertySettingsDto>();
const generalMutationsCache = new TenantIdempotencyCache<OwnerGeneralPreferencesDto>();
const opMutationsCache = new TenantIdempotencyCache<OwnerOperationalSettingsDto>();
const notifMutationsCache = new TenantIdempotencyCache<OwnerNotificationPreferencesDto>();
const masterMutationsCache = new TenantIdempotencyCache<DynamicMasterOptionDto>();

const SEED_MASTER_IDS = new Set(MOCK_MASTERS.map((m) => m.id));

function captureSettingsSnapshots() {
  return [
    snapshotArrayStore(runtimeProperties),
    snapshotArrayStore(runtimeMasters),
    snapshotArrayStore(runtimePropertySettings),
    snapshotArrayStore(runtimeOperationalSettings),
    snapshotArrayStore(runtimePropertyMealConfigs),
    snapshotArrayStore(runtimeSettingsAuditLog),
    snapshotRecordStore(runtimeGeneralPreferencesByOrg),
    snapshotRecordStore(runtimeNotificationPreferencesByOrg),
  ];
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
    requestId: generateRequestId("SET"),
  };
}

function appendAudit(
  caller: VerifiedCallerContext,
  entry: Omit<
    OwnerSettingsAuditEntryDto,
    "id" | "orgId" | "timestampIso" | "actorLabel" | "isDemoMock"
  >,
): void {
  runtimeSettingsAuditLog.unshift({
    id: `set_aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ...entry,
    orgId: caller.orgId,
    timestampIso: new Date().toISOString(),
    actorLabel: caller.actorLabel,
    isDemoMock: true,
  });
}

function computeMasterReferences(
  item: DynamicMasterOptionDto,
  orgId: string,
): {
  count: number;
  summary: string;
} {
  const orgPropIds = new Set(
    runtimeProperties.filter((p) => p.orgId === orgId).map((p) => p.id),
  );
  const orgRooms = runtimeRooms.filter(
    (r) => r.orgId === orgId || orgPropIds.has(r.propertyId),
  );

  let count = 0;
  let source = "master options";
  if (item.group === "ROOM_CATEGORY") {
    count = orgRooms.filter((r) => r.categoryCode === item.code).length;
    source = "rooms";
  } else if (item.group === "ROOM_TYPE") {
    count = orgRooms.filter(
      (r) => (r.roomTypeCode ?? "STANDARD") === item.code,
    ).length;
    source = "rooms";
  } else if (item.group === "COOLING_TYPE") {
    count = orgRooms.filter((r) => r.coolingCode === item.code).length;
    source = "rooms";
  } else if (item.group === "BED_TYPE") {
    count = orgRooms
      .flatMap((r) => r.beds)
      .filter((b) =>
        item.code === "BUNK_BED"
          ? b.bedTypeLabel.toLowerCase().includes("bunk")
          : !b.bedTypeLabel.toLowerCase().includes("bunk"),
      ).length;
    source = "beds";
  } else if (item.group === "AMENITY") {
    const roomRefs = orgRooms.filter((r) =>
      r.amenityCodes.includes(item.code),
    ).length;
    const pubRefs = MOCK_FEATURED_PROPERTIES.filter(
      (p) => orgPropIds.has(p.id) && p.amenityCodes.includes(item.code),
    ).length;
    count = roomRefs + pubRefs;
    source = "rooms & listings";
  } else if (item.group === "MEAL_SLOT") {
    count =
      runtimeMealSchedules.filter(
        (s) => (s.orgId === orgId || orgPropIds.has(s.propertyId)) && s.slotCode === item.code,
      ).length +
      runtimeMealPlans.filter(
        (p) =>
          (p.orgId === orgId || orgPropIds.has(p.propertyId)) &&
          p.includedSlots.includes(
            item.code as "BREAKFAST" | "LUNCH" | "SNACKS" | "DINNER",
          ),
      ).length +
      runtimeMealAttendance.filter(
        (a) => (a.orgId === orgId || orgPropIds.has(a.propertyId)) && a.slotCode === item.code,
      ).length;
    source = "meal schedules, plans & logs";
  } else if (item.group === "ACCOMMODATION_TYPE") {
    count =
      runtimePropertySettings.filter(
        (p) => orgPropIds.has(p.propertyId) && p.accommodationType === item.code,
      ).length +
      MOCK_FEATURED_PROPERTIES.filter(
        (p) => orgPropIds.has(p.id) && p.accommodationType === item.code,
      ).length;
    source = "properties";
  } else if (item.group === "STAFF_ROLE") {
    count = runtimeStaff.filter(
      (s) => (s.orgId === orgId || orgPropIds.has(s.propertyId)) && s.roleCode === item.code,
    ).length;
    source = "staff records";
  } else if (item.group === "SERVICE_CATEGORY") {
    count = runtimeServiceRequests.filter(
      (sr) => (sr.orgId === orgId || orgPropIds.has(sr.propertyId)) && sr.categoryCode === item.code,
    ).length;
    source = "service requests";
  } else if (item.group === "INVENTORY_CATEGORY") {
    count = runtimeInventoryItems.filter(
      (it) => (it.orgId === orgId || orgPropIds.has(it.propertyId)) && it.categoryCode === item.code,
    ).length;
    source = "inventory items";
  } else if (item.group === "PAYMENT_MODE") {
    count =
      runtimePayments.filter(
        (p) => (p.orgId === orgId || orgPropIds.has(p.propertyId)) && p.paymentModeCode === item.code,
      ).length +
      runtimeExpenses.filter(
        (e) => (e.orgId === orgId || orgPropIds.has(e.propertyId)) && e.paymentModeCode === item.code,
      ).length;
    source = "finance receipts & expenses";
  } else if (item.group === "PAYMENT_CATEGORY") {
    count = runtimePayments.filter(
      (p) => (p.orgId === orgId || orgPropIds.has(p.propertyId)) && p.categoryCode === item.code,
    ).length;
    source = "payment receipts";
  } else if (item.group === "EXPENSE_CATEGORY") {
    count = runtimeExpenses.filter(
      (e) => (e.orgId === orgId || orgPropIds.has(e.propertyId)) && e.categoryCode === item.code,
    ).length;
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

function checkTamperedOrgId<T>(
  caller: VerifiedCallerContext,
  input: unknown,
): ApiResponse<T> | null {
  if (input && typeof input === "object" && "orgId" in input) {
    const suppliedOrgId = (input as { orgId?: unknown }).orgId;
    if (suppliedOrgId !== undefined && suppliedOrgId !== caller.orgId) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message:
            "Access denied: tampered organization identifier is not permitted.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }
  }
  return null;
}

export class MockSettingsRepository implements ISettingsRepository {
  async getOwnerSettingsWorkspace(
    propertyId: string,
  ): Promise<ApiResponse<OwnerSettingsWorkspaceDto>> {
    hydrateRuntimeStore();
    const auth = requireOwnerOrStaffAccess({
      propertyId,
      allowedRoles: [...OWNER_ADMIN_PORTAL_ROLES],
    });
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, {
          message: auth.message,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { caller, property } = auth.data;
    const canManagePropertySettings = hasCallerPermission(
      caller,
      "property.manage",
    );
    const canManageOrgSettings =
      (caller.role === "ORG_OWNER" || caller.role === "ORG_ADMIN") &&
      hasCallerPermission(caller, "org.manage");

    if (!canManagePropertySettings && !canManageOrgSettings) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message:
            'Insufficient permission: Settings access requires "property.manage" or organization "org.manage".',
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Selected property settings could not be found.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    let propertySettings: OwnerPropertySettingsDto | undefined;
    let opSettings: OwnerOperationalSettingsDto | undefined;
    if (canManagePropertySettings) {
      const foundProp = runtimePropertySettings.find(
        (s) => s.propertyId === property.id && s.orgId === caller.orgId,
      );
      const foundOp = runtimeOperationalSettings.find(
        (s) => s.propertyId === property.id && s.orgId === caller.orgId,
      );
      if (!foundProp || !foundOp) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message: "Selected property settings could not be found.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      propertySettings = cloneData(foundProp);
      opSettings = cloneData(foundOp);
      const liveMealCfg = runtimePropertyMealConfigs.find(
        (c) => c.propertyId === property.id && c.orgId === caller.orgId,
      );
      if (liveMealCfg) {
        opSettings.mealsServiceEnabled = liveMealCfg.mealsServiceEnabled;
        opSettings.mealPolicyNote = liveMealCfg.mealPolicyNote;
      }
    }

    const masters: OwnerDynamicMasterRecordDto[] = canManageOrgSettings
      ? [...runtimeMasters]
          .filter((item) => item.orgId === caller.orgId)
          .sort((a, b) =>
            a.group === b.group
              ? a.sortOrder - b.sortOrder
              : a.group.localeCompare(b.group),
          )
          .map((item) => {
            const ref = computeMasterReferences(item, caller.orgId);
            return {
              ...cloneData(item),
              referenceCount: ref.count,
              referenceSummary: ref.summary,
              isSeedDefault: SEED_MASTER_IDS.has(item.id),
            };
          })
      : [];

    const masterCategories = canManageOrgSettings
      ? [...MOCK_DYNAMIC_MASTER_CATEGORIES]
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((cat) => cloneData(cat))
      : [];

    const scopedAudit = runtimeSettingsAuditLog.filter((a) => {
      if (a.orgId !== caller.orgId) return false;
      if (a.scope === "PROPERTY") {
        return canManagePropertySettings && a.propertyId === property.id;
      }
      return canManageOrgSettings;
    });

    const generalPreferences = canManageOrgSettings
      ? getGeneralPreferencesForOrg(caller.orgId)
      : undefined;
    const notificationPreferences = canManageOrgSettings
      ? getNotificationPreferencesForOrg(caller.orgId)
      : undefined;

    return buildSuccess(
      {
        property,
        canManagePropertySettings,
        canManageOrgSettings,
        propertySettingsRestrictedReason: canManagePropertySettings
          ? undefined
          : 'Property profile and operational settings require "property.manage" permission.',
        orgSettingsRestrictedReason: canManageOrgSettings
          ? undefined
          : 'Organization-wide preferences, notifications, and Dynamic Masters require Owner/Org Admin authority with "org.manage" permission.',
        propertySettings,
        generalPreferences,
        operationalSettings: opSettings,
        notificationPreferences,
        masterCategories,
        masters,
        auditHistory: scopedAudit,
      },
      { orgId: caller.orgId, propertyId: property.id },
    );
  }

  async savePropertySettings(
    input: SaveOwnerPropertySettingsInput,
  ): Promise<ApiResponse<OwnerPropertySettingsDto>> {
    hydrateRuntimeStore();
    const auth = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "property.manage",
      allowedRoles: [...OWNER_ADMIN_PORTAL_ROLES],
    });
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, {
          message: auth.message,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { caller, property } = auth.data;
    const tampered = checkTamperedOrgId<OwnerPropertySettingsDto>(caller, input);
    if (tampered) return tampered;
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Selected property settings could not be found.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const cached = propMutationsCache.get(
      caller,
      "savePropertySettings",
      property.id,
      input.idempotencyKey,
    );
    if (cached) {
      return buildSuccess(cached, {
        orgId: caller.orgId,
        propertyId: property.id,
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

    const settings = runtimePropertySettings.find(
      (s) => s.propertyId === property.id && s.orgId === caller.orgId,
    );
    if (!settings) {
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

    try {
      const saved = executeWithStoreRollback(captureSettingsSnapshots(), () => {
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
        settings.updatedBy = caller.actorLabel;

        property.name = name;
        property.locality = locality;
        property.city = city;
        property.propertyTypeCode = input.propertyTypeCode;
        property.status = input.operatingStatus;
        property.published = input.published;

        appendAudit(caller, {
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
        return cloneData(settings);
      });

      propMutationsCache.set(
        caller,
        "savePropertySettings",
        property.id,
        input.idempotencyKey,
        saved,
      );

      return buildSuccess(saved, { orgId: caller.orgId, propertyId: property.id });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to persist Property Settings; all changes were rolled back cleanly.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }
  }

  async saveGeneralPreferences(
    input: SaveOwnerGeneralPreferencesInput,
  ): Promise<ApiResponse<OwnerGeneralPreferencesDto>> {
    hydrateRuntimeStore();
    const auth = requireOwnerOrStaffAccess({
      requiredPermission: "org.manage",
      allowedRoles: ["ORG_OWNER", "ORG_ADMIN"],
    });
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, {
          message: auth.message,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { caller } = auth.data;
    const tampered = checkTamperedOrgId<OwnerGeneralPreferencesDto>(caller, input);
    if (tampered) return tampered;
    const cached = generalMutationsCache.get(
      caller,
      "saveGeneralPreferences",
      caller.orgId,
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
            "Simulated server error while saving General Preferences. Your selections were preserved—please retry.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    try {
      const saved = executeWithStoreRollback(captureSettingsSnapshots(), () => {
        const generalPrefs = ensureGeneralPreferencesForOrg(caller.orgId);
        const prevSummary = `${generalPrefs.dateFormat} / ${generalPrefs.currencyDisplay} / ${generalPrefs.defaultReportPeriod}`;
        const nowIso = new Date().toISOString();

        generalPrefs.orgId = caller.orgId;
        generalPrefs.defaultReportPeriod = input.defaultReportPeriod;
        generalPrefs.dateFormat = input.dateFormat;
        generalPrefs.currencyDisplay = input.currencyDisplay;
        generalPrefs.defaultTablePageSize = input.defaultTablePageSize;
        generalPrefs.compactTables = input.compactTables;
        generalPrefs.showDemoBadges = input.showDemoBadges;
        generalPrefs.updatedAtIso = nowIso;
        generalPrefs.updatedBy = caller.actorLabel;

        appendAudit(caller, {
          scope: "PREFERENCES",
          categoryLabel: "General Preferences",
          settingChanged: "Display & default reporting preferences",
          previousValue: prevSummary,
          newValue: `${input.dateFormat} / ${input.currencyDisplay} / ${input.defaultReportPeriod}`,
        });

        persistRuntimeSettings();
        return cloneData(generalPrefs);
      });

      generalMutationsCache.set(
        caller,
        "saveGeneralPreferences",
        caller.orgId,
        input.idempotencyKey,
        saved,
      );

      return buildSuccess(saved, { orgId: caller.orgId });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to persist General Preferences; changes were rolled back cleanly.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }
  }

  async saveOperationalSettings(
    input: SaveOwnerOperationalSettingsInput,
  ): Promise<ApiResponse<OwnerOperationalSettingsDto>> {
    hydrateRuntimeStore();
    const auth = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "property.manage",
      allowedRoles: [...OWNER_ADMIN_PORTAL_ROLES],
    });
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, {
          message: auth.message,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { caller, property } = auth.data;
    const tampered = checkTamperedOrgId<OwnerOperationalSettingsDto>(caller, input);
    if (tampered) return tampered;
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Operational settings could not be found for this property.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const cached = opMutationsCache.get(
      caller,
      "saveOperationalSettings",
      property.id,
      input.idempotencyKey,
    );
    if (cached) {
      return buildSuccess(cached, {
        orgId: caller.orgId,
        propertyId: property.id,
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

    const op = runtimeOperationalSettings.find(
      (s) => s.propertyId === property.id && s.orgId === caller.orgId,
    );
    if (!op) {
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

    try {
      const saved = executeWithStoreRollback(captureSettingsSnapshots(), () => {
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
        op.updatedBy = caller.actorLabel;

        const existingMealCfg = runtimePropertyMealConfigs.find(
          (c) => c.propertyId === property.id && c.orgId === caller.orgId,
        );
        if (!existingMealCfg) {
          runtimePropertyMealConfigs.push({
            orgId: caller.orgId,
            propertyId: property.id,
            mealsServiceEnabled: input.mealsServiceEnabled,
            mealPolicyNote: op.mealPolicyNote,
            updatedAtIso: nowIso,
            updatedBy: caller.actorLabel,
            isDemoMock: true,
          });
        } else {
          existingMealCfg.orgId = caller.orgId;
          existingMealCfg.mealsServiceEnabled = input.mealsServiceEnabled;
          existingMealCfg.mealPolicyNote = op.mealPolicyNote;
          existingMealCfg.updatedAtIso = nowIso;
          existingMealCfg.updatedBy = caller.actorLabel;
        }

        appendAudit(caller, {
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
        return cloneData(op);
      });

      opMutationsCache.set(
        caller,
        "saveOperationalSettings",
        property.id,
        input.idempotencyKey,
        saved,
      );

      return buildSuccess(saved, { orgId: caller.orgId, propertyId: property.id });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to persist Operational Settings; all changes were rolled back cleanly.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }
  }

  async saveNotificationPreferences(
    input: SaveOwnerNotificationPreferencesInput,
  ): Promise<ApiResponse<OwnerNotificationPreferencesDto>> {
    hydrateRuntimeStore();
    const auth = requireOwnerOrStaffAccess({
      requiredPermission: "org.manage",
      allowedRoles: ["ORG_OWNER", "ORG_ADMIN"],
    });
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, {
          message: auth.message,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { caller } = auth.data;
    const tampered = checkTamperedOrgId<OwnerNotificationPreferencesDto>(caller, input);
    if (tampered) return tampered;
    const cached = notifMutationsCache.get(
      caller,
      "saveNotificationPreferences",
      caller.orgId,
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
            "Simulated server error while saving Notification Preferences. Your toggles were preserved—please retry.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    try {
      const saved = executeWithStoreRollback(captureSettingsSnapshots(), () => {
        const nowIso = new Date().toISOString();
        const notifPrefs = ensureNotificationPreferencesForOrg(caller.orgId);
        notifPrefs.orgId = caller.orgId;
        notifPrefs.bookingAlerts = input.bookingAlerts;
        notifPrefs.paymentAlerts = input.paymentAlerts;
        notifPrefs.serviceRequestAlerts = input.serviceRequestAlerts;
        notifPrefs.lowStockAlerts = input.lowStockAlerts;
        notifPrefs.mealAlerts = input.mealAlerts;
        notifPrefs.updatedAtIso = nowIso;
        notifPrefs.updatedBy = caller.actorLabel;

        const activeCount = [
          input.bookingAlerts,
          input.paymentAlerts,
          input.serviceRequestAlerts,
          input.lowStockAlerts,
          input.mealAlerts,
        ].filter(Boolean).length;

        appendAudit(caller, {
          scope: "PREFERENCES",
          categoryLabel: "Notification Preferences",
          settingChanged: "Demo alert channel toggles (no external delivery wired)",
          previousValue: "Previous demo alert state",
          newValue: `${activeCount} of 5 alert topics enabled (demo-only)`,
        });

        persistRuntimeSettings();
        return cloneData(notifPrefs);
      });

      notifMutationsCache.set(
        caller,
        "saveNotificationPreferences",
        caller.orgId,
        input.idempotencyKey,
        saved,
      );

      return buildSuccess(saved, { orgId: caller.orgId });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to persist Notification Preferences; changes were rolled back cleanly.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }
  }

  async saveDynamicMasterOption(
    input: SaveDynamicMasterOptionInput,
  ): Promise<ApiResponse<DynamicMasterOptionDto>> {
    hydrateRuntimeStore();
    const auth = requireOwnerOrStaffAccess({
      requiredPermission: "org.manage",
      allowedRoles: ["ORG_OWNER", "ORG_ADMIN"],
    });
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, {
          message: auth.message,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { caller } = auth.data;
    const tampered = checkTamperedOrgId<DynamicMasterOptionDto>(caller, input);
    if (tampered) return tampered;
    const cached = masterMutationsCache.get(
      caller,
      "saveDynamicMasterOption",
      caller.orgId,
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
      const orgCheck = assertSameOrg(caller, existing.orgId, "dynamic master");
      if (!orgCheck.ok) {
        return {
          success: false,
          error: createApiErrorDetail(orgCheck.status, {
            message: orgCheck.message,
          }),
          requestId: generateRequestId("ERR"),
        };
      }
    }

    const duplicate = runtimeMasters.find(
      (m) =>
        m.orgId === caller.orgId &&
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

    if (input.masterId) {
      const existing = runtimeMasters.find(
        (m) => m.id === input.masterId && m.orgId === caller.orgId,
      );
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
    }

    try {
      const saved = executeWithStoreRollback(captureSettingsSnapshots(), () => {
        let mutated: DynamicMasterOptionDto;
        if (input.masterId) {
          const existing = runtimeMasters.find(
            (m) => m.id === input.masterId && m.orgId === caller.orgId,
          )!;
          const prevState = `${existing.label} (${existing.isActive ? "Active" : "Inactive"})`;
          existing.label = cleanLabel;
          existing.sortOrder = input.sortOrder;
          existing.isActive = input.isActive;
          mutated = existing;

          appendAudit(caller, {
            scope: "GLOBAL",
            categoryLabel: "Dynamic Masters",
            settingChanged: `${existing.group} · ${existing.code}`,
            previousValue: prevState,
            newValue: `${cleanLabel} (${input.isActive ? "Active" : "Inactive"})`,
            reason: input.reason?.trim() || undefined,
          });
        } else {
          mutated = {
            id: `mst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            orgId: caller.orgId,
            group: input.group,
            code: cleanCode,
            label: cleanLabel,
            sortOrder: input.sortOrder,
            isActive: input.isActive,
          };
          runtimeMasters.push(mutated);

          appendAudit(caller, {
            scope: "GLOBAL",
            categoryLabel: "Dynamic Masters",
            settingChanged: `Added ${mutated.group} · ${mutated.code}`,
            previousValue: "None",
            newValue: `${mutated.label} (${mutated.isActive ? "Active" : "Inactive"})`,
            reason: input.reason?.trim() || undefined,
          });
        }

        persistRuntimeSettings();
        return cloneData(mutated);
      });

      masterMutationsCache.set(
        caller,
        "saveDynamicMasterOption",
        caller.orgId,
        input.idempotencyKey,
        saved,
      );

      return buildSuccess(saved, { orgId: caller.orgId });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to persist Dynamic Master value; changes were rolled back cleanly.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }
  }

  async deleteDynamicMasterOption(
    input: DeleteDynamicMasterOptionInput,
  ): Promise<ApiResponse<{ deletedId: string }>> {
    hydrateRuntimeStore();
    const auth = requireOwnerOrStaffAccess({
      requiredPermission: "org.manage",
      allowedRoles: ["ORG_OWNER", "ORG_ADMIN"],
    });
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, {
          message: auth.message,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { caller } = auth.data;
    const tampered = checkTamperedOrgId<{ deletedId: string }>(caller, input);
    if (tampered) return tampered;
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
    const orgCheck = assertSameOrg(caller, target.orgId, "dynamic master");
    if (!orgCheck.ok) {
      return {
        success: false,
        error: createApiErrorDetail(orgCheck.status, {
          message: orgCheck.message,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const refs = computeMasterReferences(target, caller.orgId);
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

    try {
      const deletedId = executeWithStoreRollback(
        captureSettingsSnapshots(),
        () => {
          const curIdx = runtimeMasters.findIndex(
            (m) => m.id === input.masterId && m.orgId === caller.orgId,
          );
          if (curIdx === -1) {
            throw new Error("Master value disappeared before delete.");
          }
          runtimeMasters.splice(curIdx, 1);
          appendAudit(caller, {
            scope: "GLOBAL",
            categoryLabel: "Dynamic Masters",
            settingChanged: `Deleted unreferenced custom value ${target.group} · ${target.code}`,
            previousValue: target.label,
            newValue: "Removed",
            reason: input.reason?.trim() || undefined,
          });
          persistRuntimeSettings();
          return target.id;
        },
      );

      return buildSuccess({ deletedId }, { orgId: caller.orgId });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to delete Dynamic Master value; changes were rolled back cleanly.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }
  }
}
