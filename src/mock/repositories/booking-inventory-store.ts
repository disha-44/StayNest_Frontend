import {
  MOCK_OWNER_BOOKINGS,
  MOCK_OWNER_PUBLIC_INQUIRIES,
} from "@/mock/data/bookings-seed";
import { MOCK_OWNER_RESIDENTS } from "@/mock/data/residents-seed";
import { MOCK_OWNER_STAFF } from "@/mock/data/staff-seed";
import {
  MOCK_OWNER_EXPENSES,
  MOCK_OWNER_PAYMENTS,
} from "@/mock/data/finance-seed";
import { MOCK_OWNER_SERVICE_REQUESTS } from "@/mock/data/service-requests-seed";
import {
  MOCK_OWNER_MEAL_ATTENDANCE,
  MOCK_OWNER_MEAL_PLANS,
  MOCK_OWNER_MEAL_SCHEDULES,
  MOCK_OWNER_MEAL_SUBSCRIPTIONS,
  MOCK_PROPERTY_MEAL_CONFIGS,
} from "@/mock/data/meals-seed";
import {
  MOCK_OWNER_INVENTORY_ITEMS,
  MOCK_OWNER_INVENTORY_TRANSACTIONS,
} from "@/mock/data/inventory-seed";
import {
  MOCK_GENERAL_PREFERENCES,
  MOCK_NOTIFICATION_PREFERENCES,
  MOCK_OPERATIONAL_SETTINGS,
  MOCK_PROPERTY_SETTINGS,
  MOCK_SETTINGS_AUDIT_LOG,
} from "@/mock/data/settings-seed";
import {
  MOCK_CMS_AUDIT_LOG,
  MOCK_CMS_HOMEPAGE_RECORD,
  MOCK_CMS_PROPERTY_RECORDS,
} from "@/mock/data/cms-seed";
import { MOCK_PROPERTY_DETAIL_EXTENSIONS } from "@/mock/data/public/property-details";
import { MOCK_MASTERS, MOCK_PROPERTIES, MOCK_ROOMS } from "@/mock/data/seed";
import type {
  CmsAuditEntryDto,
  CmsHomepageContentRecordDto,
  CmsPropertyContentRecordDto,
  DynamicMasterOptionDto,
  OwnerBookingDto,
  OwnerExpenseRecordDto,
  OwnerGeneralPreferencesDto,
  OwnerInventoryItemDto,
  OwnerInventoryTransactionDto,
  OwnerMealAttendanceDto,
  OwnerMealPlanDto,
  OwnerMealScheduleEntryDto,
  OwnerMealSubscriptionDto,
  OwnerNotificationPreferencesDto,
  OwnerOnboardingRecordDto,
  OwnerOperationalSettingsDto,
  OwnerPaymentRecordDto,
  OwnerPropertyMealConfigDto,
  OwnerPropertySettingsDto,
  OwnerPublicInquiryDto,
  OwnerServiceRequestDto,
  OwnerSettingsAuditEntryDto,
  OwnerResidentDto,
  OwnerRoomCategoryOptionDto,
  OwnerStaffMemberDto,
  PropertySummaryDto,
  ResidentMealRequestDto,
  ResidentMoveOutRequestDto,
  ResidentRenewalRequestDto,
  RoomCatalogItemDto,
} from "@/types/entities";

const STORAGE_KEYS = {
  rooms: "staynest_demo_runtime_rooms_v1",
  bookings: "staynest_demo_runtime_bookings_v1",
  inquiries: "staynest_demo_runtime_inquiries_v1",
  residents: "staynest_demo_runtime_residents_v1",
  staff: "staynest_demo_runtime_staff_v1",
  inventoryItems: "staynest_demo_runtime_inventory_items_v1",
  inventoryTransactions: "staynest_demo_runtime_inventory_transactions_v1",
  payments: "staynest_demo_runtime_payments_v1",
  expenses: "staynest_demo_runtime_expenses_v1",
  serviceRequests: "staynest_demo_runtime_service_requests_v1",
  mealConfigs: "staynest_demo_runtime_meal_configs_v1",
  mealSchedules: "staynest_demo_runtime_meal_schedules_v1",
  mealPlans: "staynest_demo_runtime_meal_plans_v1",
  mealSubscriptions: "staynest_demo_runtime_meal_subscriptions_v1",
  mealAttendance: "staynest_demo_runtime_meal_attendance_v1",
  properties: "staynest_demo_runtime_properties_v1",
  masters: "staynest_demo_runtime_masters_v1",
  propertySettings: "staynest_demo_runtime_property_settings_v1",
  generalPreferences: "staynest_demo_runtime_general_prefs_v1",
  operationalSettings: "staynest_demo_runtime_operational_settings_v1",
  notificationPreferences: "staynest_demo_runtime_notification_prefs_v1",
  settingsAudit: "staynest_demo_runtime_settings_audit_v1",
  cmsHomepage: "staynest_demo_runtime_cms_homepage_v1",
  cmsProperties: "staynest_demo_runtime_cms_properties_v1",
  cmsAudit: "staynest_demo_runtime_cms_audit_v1",
  activeResidentId: "staynest_demo_active_resident_v1",
  residentMoveOutRequests: "staynest_demo_resident_moveout_reqs_v1",
  residentMealRequests: "staynest_demo_resident_meal_reqs_v1",
  onboardingRecords: "staynest_demo_runtime_onboarding_v1",
  residentRenewalRequests: "staynest_demo_resident_renewal_reqs_v1",
} as const;

/**
 * Shared runtime store synchronizing Owner Rooms Inventory, Public Inquiries,
 * Owner Booking Allocations, and Resident Records across Next.js route groups
 * via in-memory state backed cleanly by window.sessionStorage (no real database).
 */
export const runtimeRooms: RoomCatalogItemDto[] = structuredClone(MOCK_ROOMS);
export const runtimeBookings: OwnerBookingDto[] = structuredClone(MOCK_OWNER_BOOKINGS);
export const runtimePublicInquiries: OwnerPublicInquiryDto[] = structuredClone(
  MOCK_OWNER_PUBLIC_INQUIRIES,
);
export const runtimeResidents: OwnerResidentDto[] = structuredClone(MOCK_OWNER_RESIDENTS);
export const runtimeStaff: OwnerStaffMemberDto[] = structuredClone(MOCK_OWNER_STAFF);
export const runtimeInventoryItems: OwnerInventoryItemDto[] = structuredClone(
  MOCK_OWNER_INVENTORY_ITEMS,
);
export const runtimeInventoryTransactions: OwnerInventoryTransactionDto[] =
  structuredClone(MOCK_OWNER_INVENTORY_TRANSACTIONS);
export const runtimePayments: OwnerPaymentRecordDto[] = structuredClone(
  MOCK_OWNER_PAYMENTS,
);
export const runtimeExpenses: OwnerExpenseRecordDto[] = structuredClone(
  MOCK_OWNER_EXPENSES,
);
export const runtimeServiceRequests: OwnerServiceRequestDto[] = structuredClone(
  MOCK_OWNER_SERVICE_REQUESTS,
);
export const runtimePropertyMealConfigs: OwnerPropertyMealConfigDto[] =
  structuredClone(MOCK_PROPERTY_MEAL_CONFIGS);
export const runtimeMealSchedules: OwnerMealScheduleEntryDto[] =
  structuredClone(MOCK_OWNER_MEAL_SCHEDULES);
export const runtimeMealPlans: OwnerMealPlanDto[] = structuredClone(
  MOCK_OWNER_MEAL_PLANS,
);
export const runtimeMealSubscriptions: OwnerMealSubscriptionDto[] =
  structuredClone(MOCK_OWNER_MEAL_SUBSCRIPTIONS);
export const runtimeMealAttendance: OwnerMealAttendanceDto[] = structuredClone(
  MOCK_OWNER_MEAL_ATTENDANCE,
);
export const runtimeProperties: PropertySummaryDto[] = structuredClone(
  MOCK_PROPERTIES,
);
export const runtimeMasters: DynamicMasterOptionDto[] = structuredClone(
  MOCK_MASTERS,
);
export const runtimePropertySettings: OwnerPropertySettingsDto[] =
  structuredClone(MOCK_PROPERTY_SETTINGS);
export const runtimeGeneralPreferences: OwnerGeneralPreferencesDto =
  structuredClone(MOCK_GENERAL_PREFERENCES);
export const runtimeOperationalSettings: OwnerOperationalSettingsDto[] =
  structuredClone(MOCK_OPERATIONAL_SETTINGS);
export const runtimeNotificationPreferences: OwnerNotificationPreferencesDto =
  structuredClone(MOCK_NOTIFICATION_PREFERENCES);
export const runtimeSettingsAuditLog: OwnerSettingsAuditEntryDto[] =
  structuredClone(MOCK_SETTINGS_AUDIT_LOG);
export const runtimeCmsHomepage: CmsHomepageContentRecordDto = structuredClone(
  MOCK_CMS_HOMEPAGE_RECORD,
);
export const runtimeCmsProperties: CmsPropertyContentRecordDto[] =
  structuredClone(MOCK_CMS_PROPERTY_RECORDS);
export const runtimeCmsAuditLog: CmsAuditEntryDto[] =
  structuredClone(MOCK_CMS_AUDIT_LOG);
export const runtimeResidentSessionState: { activeResidentId: string | null } = {
  activeResidentId: "res_1001",
};
export const runtimeResidentMoveOutRequests: ResidentMoveOutRequestDto[] = [];
export const runtimeResidentMealRequests: ResidentMealRequestDto[] = [];
export const runtimeOnboardingRecords: OwnerOnboardingRecordDto[] = [];
export const runtimeResidentRenewalRequests: ResidentRenewalRequestDto[] = [];

let hasHydratedSession = false;

function replaceArrayContents<T>(target: T[], next: T[]): void {
  target.splice(0, target.length, ...next);
}

export function hydrateRuntimeStore(): void {
  if (hasHydratedSession || typeof window === "undefined") return;
  hasHydratedSession = true;
  try {
    const rawRooms = window.sessionStorage.getItem(STORAGE_KEYS.rooms);
    if (rawRooms) {
      const parsed = JSON.parse(rawRooms) as RoomCatalogItemDto[];
      if (Array.isArray(parsed)) replaceArrayContents(runtimeRooms, parsed);
    }

    const rawBookings = window.sessionStorage.getItem(STORAGE_KEYS.bookings);
    if (rawBookings) {
      const parsed = JSON.parse(rawBookings) as OwnerBookingDto[];
      if (Array.isArray(parsed)) replaceArrayContents(runtimeBookings, parsed);
    }

    const rawInquiries = window.sessionStorage.getItem(STORAGE_KEYS.inquiries);
    if (rawInquiries) {
      const parsed = JSON.parse(rawInquiries) as OwnerPublicInquiryDto[];
      if (Array.isArray(parsed)) replaceArrayContents(runtimePublicInquiries, parsed);
    }

    const rawResidents = window.sessionStorage.getItem(STORAGE_KEYS.residents);
    if (rawResidents) {
      const parsed = JSON.parse(rawResidents) as OwnerResidentDto[];
      if (Array.isArray(parsed)) replaceArrayContents(runtimeResidents, parsed);
    }

    const rawStaff = window.sessionStorage.getItem(STORAGE_KEYS.staff);
    if (rawStaff) {
      const parsed = JSON.parse(rawStaff) as OwnerStaffMemberDto[];
      if (Array.isArray(parsed)) replaceArrayContents(runtimeStaff, parsed);
    }

    const rawInvItems = window.sessionStorage.getItem(STORAGE_KEYS.inventoryItems);
    if (rawInvItems) {
      const parsed = JSON.parse(rawInvItems) as OwnerInventoryItemDto[];
      if (Array.isArray(parsed)) replaceArrayContents(runtimeInventoryItems, parsed);
    }

    const rawInvTx = window.sessionStorage.getItem(
      STORAGE_KEYS.inventoryTransactions,
    );
    if (rawInvTx) {
      const parsed = JSON.parse(rawInvTx) as OwnerInventoryTransactionDto[];
      if (Array.isArray(parsed))
        replaceArrayContents(runtimeInventoryTransactions, parsed);
    }

    const rawPayments = window.sessionStorage.getItem(STORAGE_KEYS.payments);
    if (rawPayments) {
      const parsed = JSON.parse(rawPayments) as OwnerPaymentRecordDto[];
      if (Array.isArray(parsed)) replaceArrayContents(runtimePayments, parsed);
    }

    const rawExpenses = window.sessionStorage.getItem(STORAGE_KEYS.expenses);
    if (rawExpenses) {
      const parsed = JSON.parse(rawExpenses) as OwnerExpenseRecordDto[];
      if (Array.isArray(parsed)) replaceArrayContents(runtimeExpenses, parsed);
    }

    const rawServiceRequests = window.sessionStorage.getItem(
      STORAGE_KEYS.serviceRequests,
    );
    if (rawServiceRequests) {
      const parsed = JSON.parse(
        rawServiceRequests,
      ) as OwnerServiceRequestDto[];
      if (Array.isArray(parsed)) {
        replaceArrayContents(runtimeServiceRequests, parsed);
      }
    }

    const rawMealConfigs = window.sessionStorage.getItem(
      STORAGE_KEYS.mealConfigs,
    );
    if (rawMealConfigs) {
      const parsed = JSON.parse(rawMealConfigs) as OwnerPropertyMealConfigDto[];
      if (Array.isArray(parsed)) {
        replaceArrayContents(runtimePropertyMealConfigs, parsed);
      }
    }

    const rawMealSchedules = window.sessionStorage.getItem(
      STORAGE_KEYS.mealSchedules,
    );
    if (rawMealSchedules) {
      const parsed = JSON.parse(rawMealSchedules) as OwnerMealScheduleEntryDto[];
      if (Array.isArray(parsed)) {
        replaceArrayContents(runtimeMealSchedules, parsed);
      }
    }

    const rawMealPlans = window.sessionStorage.getItem(STORAGE_KEYS.mealPlans);
    if (rawMealPlans) {
      const parsed = JSON.parse(rawMealPlans) as OwnerMealPlanDto[];
      if (Array.isArray(parsed)) {
        replaceArrayContents(runtimeMealPlans, parsed);
      }
    }

    const rawMealSubs = window.sessionStorage.getItem(
      STORAGE_KEYS.mealSubscriptions,
    );
    if (rawMealSubs) {
      const parsed = JSON.parse(rawMealSubs) as OwnerMealSubscriptionDto[];
      if (Array.isArray(parsed)) {
        replaceArrayContents(runtimeMealSubscriptions, parsed);
      }
    }

    const rawMealAttendance = window.sessionStorage.getItem(
      STORAGE_KEYS.mealAttendance,
    );
    if (rawMealAttendance) {
      const parsed = JSON.parse(rawMealAttendance) as OwnerMealAttendanceDto[];
      if (Array.isArray(parsed)) {
        replaceArrayContents(runtimeMealAttendance, parsed);
      }
    }

    const rawProps = window.sessionStorage.getItem(STORAGE_KEYS.properties);
    if (rawProps) {
      const parsed = JSON.parse(rawProps) as PropertySummaryDto[];
      if (Array.isArray(parsed)) replaceArrayContents(runtimeProperties, parsed);
    }

    const rawMasters = window.sessionStorage.getItem(STORAGE_KEYS.masters);
    if (rawMasters) {
      const parsed = JSON.parse(rawMasters) as DynamicMasterOptionDto[];
      if (Array.isArray(parsed)) replaceArrayContents(runtimeMasters, parsed);
    }

    const rawPropSettings = window.sessionStorage.getItem(
      STORAGE_KEYS.propertySettings,
    );
    if (rawPropSettings) {
      const parsed = JSON.parse(rawPropSettings) as OwnerPropertySettingsDto[];
      if (Array.isArray(parsed))
        replaceArrayContents(runtimePropertySettings, parsed);
    }

    const rawGenPrefs = window.sessionStorage.getItem(
      STORAGE_KEYS.generalPreferences,
    );
    if (rawGenPrefs) {
      const parsed = JSON.parse(rawGenPrefs) as OwnerGeneralPreferencesDto;
      if (parsed && typeof parsed === "object") {
        Object.assign(runtimeGeneralPreferences, parsed);
      }
    }

    const rawOpSettings = window.sessionStorage.getItem(
      STORAGE_KEYS.operationalSettings,
    );
    if (rawOpSettings) {
      const parsed = JSON.parse(rawOpSettings) as OwnerOperationalSettingsDto[];
      if (Array.isArray(parsed))
        replaceArrayContents(runtimeOperationalSettings, parsed);
    }

    const rawNotifPrefs = window.sessionStorage.getItem(
      STORAGE_KEYS.notificationPreferences,
    );
    if (rawNotifPrefs) {
      const parsed = JSON.parse(
        rawNotifPrefs,
      ) as OwnerNotificationPreferencesDto;
      if (parsed && typeof parsed === "object") {
        Object.assign(runtimeNotificationPreferences, parsed);
      }
    }

    const rawSettingsAudit = window.sessionStorage.getItem(
      STORAGE_KEYS.settingsAudit,
    );
    if (rawSettingsAudit) {
      const parsed = JSON.parse(
        rawSettingsAudit,
      ) as OwnerSettingsAuditEntryDto[];
      if (Array.isArray(parsed))
        replaceArrayContents(runtimeSettingsAuditLog, parsed);
    }

    const rawCmsHomepage = window.sessionStorage.getItem(
      STORAGE_KEYS.cmsHomepage,
    );
    if (rawCmsHomepage) {
      const parsed = JSON.parse(rawCmsHomepage) as CmsHomepageContentRecordDto;
      if (parsed && typeof parsed === "object" && parsed.draft && parsed.published) {
        Object.assign(runtimeCmsHomepage, parsed);
      }
    }

    const rawCmsProps = window.sessionStorage.getItem(
      STORAGE_KEYS.cmsProperties,
    );
    if (rawCmsProps) {
      const parsed = JSON.parse(rawCmsProps) as CmsPropertyContentRecordDto[];
      if (Array.isArray(parsed)) {
        replaceArrayContents(runtimeCmsProperties, parsed);
      }
    }

    const rawCmsAudit = window.sessionStorage.getItem(STORAGE_KEYS.cmsAudit);
    if (rawCmsAudit) {
      const parsed = JSON.parse(rawCmsAudit) as CmsAuditEntryDto[];
      if (Array.isArray(parsed)) replaceArrayContents(runtimeCmsAuditLog, parsed);
    }

    const rawActiveResId = window.sessionStorage.getItem(
      STORAGE_KEYS.activeResidentId,
    );
    if (rawActiveResId !== null) {
      runtimeResidentSessionState.activeResidentId =
        rawActiveResId === "__NULL__" ? null : rawActiveResId;
    }

    const rawResMoveOutReqs = window.sessionStorage.getItem(
      STORAGE_KEYS.residentMoveOutRequests,
    );
    if (rawResMoveOutReqs) {
      const parsed = JSON.parse(rawResMoveOutReqs) as ResidentMoveOutRequestDto[];
      if (Array.isArray(parsed)) {
        replaceArrayContents(runtimeResidentMoveOutRequests, parsed);
      }
    }

    const rawResMealReqs = window.sessionStorage.getItem(
      STORAGE_KEYS.residentMealRequests,
    );
    if (rawResMealReqs) {
      const parsed = JSON.parse(rawResMealReqs) as ResidentMealRequestDto[];
      if (Array.isArray(parsed)) {
        replaceArrayContents(runtimeResidentMealRequests, parsed);
      }
    }

    const rawOnboarding = window.sessionStorage.getItem(
      STORAGE_KEYS.onboardingRecords,
    );
    if (rawOnboarding) {
      const parsed = JSON.parse(rawOnboarding) as OwnerOnboardingRecordDto[];
      if (Array.isArray(parsed)) {
        replaceArrayContents(runtimeOnboardingRecords, parsed);
      }
    }

    const rawRenewals = window.sessionStorage.getItem(
      STORAGE_KEYS.residentRenewalRequests,
    );
    if (rawRenewals) {
      const parsed = JSON.parse(rawRenewals) as ResidentRenewalRequestDto[];
      if (Array.isArray(parsed)) {
        replaceArrayContents(runtimeResidentRenewalRequests, parsed);
      }
    }
  } catch {
    // Ignore storage quota or serialization issues in restricted environments
  }
}

export function persistRuntimeRooms(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEYS.rooms, JSON.stringify(runtimeRooms));
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeBookings(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(runtimeBookings));
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeInquiries(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.inquiries,
      JSON.stringify(runtimePublicInquiries),
    );
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeResidents(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.residents,
      JSON.stringify(runtimeResidents),
    );
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeStaff(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.staff,
      JSON.stringify(runtimeStaff),
    );
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeInventory(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.inventoryItems,
      JSON.stringify(runtimeInventoryItems),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.inventoryTransactions,
      JSON.stringify(runtimeInventoryTransactions),
    );
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeFinance(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.payments,
      JSON.stringify(runtimePayments),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.expenses,
      JSON.stringify(runtimeExpenses),
    );
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeServiceRequests(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.serviceRequests,
      JSON.stringify(runtimeServiceRequests),
    );
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeMeals(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.mealConfigs,
      JSON.stringify(runtimePropertyMealConfigs),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.mealSchedules,
      JSON.stringify(runtimeMealSchedules),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.mealPlans,
      JSON.stringify(runtimeMealPlans),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.mealSubscriptions,
      JSON.stringify(runtimeMealSubscriptions),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.mealAttendance,
      JSON.stringify(runtimeMealAttendance),
    );
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeSettings(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.properties,
      JSON.stringify(runtimeProperties),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.masters,
      JSON.stringify(runtimeMasters),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.propertySettings,
      JSON.stringify(runtimePropertySettings),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.generalPreferences,
      JSON.stringify(runtimeGeneralPreferences),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.operationalSettings,
      JSON.stringify(runtimeOperationalSettings),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.notificationPreferences,
      JSON.stringify(runtimeNotificationPreferences),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.settingsAudit,
      JSON.stringify(runtimeSettingsAuditLog),
    );
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeCms(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.cmsHomepage,
      JSON.stringify(runtimeCmsHomepage),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.cmsProperties,
      JSON.stringify(runtimeCmsProperties),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.cmsAudit,
      JSON.stringify(runtimeCmsAuditLog),
    );
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeResidentSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.activeResidentId,
      runtimeResidentSessionState.activeResidentId ?? "__NULL__",
    );
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeResidentRequests(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.residentMoveOutRequests,
      JSON.stringify(runtimeResidentMoveOutRequests),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.residentMealRequests,
      JSON.stringify(runtimeResidentMealRequests),
    );
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeOnboardingRecords(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.onboardingRecords,
      JSON.stringify(runtimeOnboardingRecords),
    );
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeRenewalRequests(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEYS.residentRenewalRequests,
      JSON.stringify(runtimeResidentRenewalRequests),
    );
  } catch {
    // Ignore storage issues
  }
}

export function getPropertyRoomCategoryOptions(
  property: PropertySummaryDto,
): OwnerRoomCategoryOptionDto[] {
  const ext = MOCK_PROPERTY_DETAIL_EXTENSIONS[property.slug];
  if (!ext) return [];
  return ext.roomCategories.map((rc) => {
    const sharingMaster = MOCK_MASTERS.find(
      (m) =>
        m.group === "ROOM_CATEGORY" &&
        m.label.toLowerCase() === rc.sharingLabel.toLowerCase(),
    );
    const coolingMaster = MOCK_MASTERS.find(
      (m) =>
        m.group === "COOLING_TYPE" &&
        m.label.toLowerCase() === rc.coolingLabel.toLowerCase(),
    );
    return {
      id: rc.id,
      propertyId: property.id,
      slug: rc.slug,
      name: rc.name,
      sharingCode: sharingMaster?.code ?? rc.sharingLabel.toUpperCase(),
      sharingLabel: rc.sharingLabel,
      coolingCode: coolingMaster?.code ?? (rc.coolingLabel === "AC" ? "AC" : "NON_AC"),
      coolingLabel: rc.coolingLabel,
      occupancyMode: rc.occupancyMode,
      monthlyRent: rc.monthlyRent,
      securityDeposit: rc.securityDeposit,
      billingIntervalLabel: rc.billingIntervalLabel,
    };
  });
}

export function recalculateRoomAvailableCount(room: RoomCatalogItemDto): void {
  room.availableBedCount = room.beds.filter((b) => b.state === "AVAILABLE").length;
}
