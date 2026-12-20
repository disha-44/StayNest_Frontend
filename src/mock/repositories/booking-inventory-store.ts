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
  MOCK_GENERAL_PREFERENCES_BY_ORG,
  MOCK_NOTIFICATION_PREFERENCES_BY_ORG,
  MOCK_OPERATIONAL_SETTINGS,
  MOCK_PROPERTY_SETTINGS,
  MOCK_SETTINGS_AUDIT_LOG,
} from "@/mock/data/settings-seed";
import {
  MOCK_CMS_AUDIT_LOG,
  MOCK_CMS_HOMEPAGE_RECORDS_BY_ORG,
  MOCK_CMS_PROPERTY_RECORDS,
} from "@/mock/data/cms-seed";
import { MOCK_PROPERTY_DETAIL_EXTENSIONS } from "@/mock/data/public/property-details";
import {
  MOCK_MASTERS,
  MOCK_ORGANIZATIONS,
  MOCK_ORG_MEMBERSHIPS,
  MOCK_PROPERTIES,
  MOCK_ROOMS,
} from "@/mock/data/seed";
import type { EntityId } from "@/types/common";
import type {
  CmsAuditEntryDto,
  CmsHomepageContentRecordDto,
  CmsPropertyContentRecordDto,
  DynamicMasterOptionDto,
  OrganizationDto,
  OrgMembershipDto,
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
  OwnerResidentDto,
  OwnerRoomCategoryOptionDto,
  OwnerServiceRequestDto,
  OwnerSettingsAuditEntryDto,
  OwnerStaffMemberDto,
  PropertySummaryDto,
  ResidentMealRequestDto,
  ResidentMoveOutRequestDto,
  ResidentRenewalRequestDto,
  RoomCatalogItemDto,
} from "@/types/entities";

export const DEFAULT_DEMO_ORG_ID: EntityId = "org_sunrise_01";
export const STORAGE_SCHEMA_VERSION = "2";

const LEGACY_V1_STORAGE_KEYS = {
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

export const STORAGE_KEYS = {
  schemaVersion: "staynest_demo_storage_schema_version",
  organizations: "staynest_demo_runtime_organizations_v2",
  orgMemberships: "staynest_demo_runtime_org_memberships_v2",
  rooms: "staynest_demo_runtime_rooms_v2",
  bookings: "staynest_demo_runtime_bookings_v2",
  inquiries: "staynest_demo_runtime_inquiries_v2",
  residents: "staynest_demo_runtime_residents_v2",
  staff: "staynest_demo_runtime_staff_v2",
  inventoryItems: "staynest_demo_runtime_inventory_items_v2",
  inventoryTransactions: "staynest_demo_runtime_inventory_transactions_v2",
  payments: "staynest_demo_runtime_payments_v2",
  expenses: "staynest_demo_runtime_expenses_v2",
  serviceRequests: "staynest_demo_runtime_service_requests_v2",
  mealConfigs: "staynest_demo_runtime_meal_configs_v2",
  mealSchedules: "staynest_demo_runtime_meal_schedules_v2",
  mealPlans: "staynest_demo_runtime_meal_plans_v2",
  mealSubscriptions: "staynest_demo_runtime_meal_subscriptions_v2",
  mealAttendance: "staynest_demo_runtime_meal_attendance_v2",
  properties: "staynest_demo_runtime_properties_v2",
  masters: "staynest_demo_runtime_masters_v2",
  propertySettings: "staynest_demo_runtime_property_settings_v2",
  generalPreferencesByOrg: "staynest_demo_runtime_general_prefs_by_org_v2",
  operationalSettings: "staynest_demo_runtime_operational_settings_v2",
  notificationPreferencesByOrg: "staynest_demo_runtime_notification_prefs_by_org_v2",
  settingsAudit: "staynest_demo_runtime_settings_audit_v2",
  cmsHomepageByOrg: "staynest_demo_runtime_cms_homepage_by_org_v2",
  cmsProperties: "staynest_demo_runtime_cms_properties_v2",
  cmsAudit: "staynest_demo_runtime_cms_audit_v2",
  activeSession: "staynest_demo_active_session_v2",
  activeResidentId: "staynest_demo_active_resident_v2",
  residentMoveOutRequests: "staynest_demo_resident_moveout_reqs_v2",
  residentMealRequests: "staynest_demo_resident_meal_reqs_v2",
  onboardingRecords: "staynest_demo_runtime_onboarding_v2",
  residentRenewalRequests: "staynest_demo_resident_renewal_reqs_v2",
} as const;

type StorageLike = Pick<Storage, "getItem" | "setItem">;

/**
 * Shared runtime store synchronizing Multi-Organization entities, Owner ERP modules,
 * Public CMS snapshots, and Resident Portal records across Next.js route groups
 * via in-memory state backed cleanly by window.sessionStorage (no real database).
 */
export const runtimeOrganizations: OrganizationDto[] =
  structuredClone(MOCK_ORGANIZATIONS);
export const runtimeOrgMemberships: OrgMembershipDto[] =
  structuredClone(MOCK_ORG_MEMBERSHIPS);
export const runtimeRooms: RoomCatalogItemDto[] = structuredClone(MOCK_ROOMS);
export const runtimeBookings: OwnerBookingDto[] =
  structuredClone(MOCK_OWNER_BOOKINGS);
export const runtimePublicInquiries: OwnerPublicInquiryDto[] = structuredClone(
  MOCK_OWNER_PUBLIC_INQUIRIES,
);
export const runtimeResidents: OwnerResidentDto[] =
  structuredClone(MOCK_OWNER_RESIDENTS);
export const runtimeStaff: OwnerStaffMemberDto[] =
  structuredClone(MOCK_OWNER_STAFF);
export const runtimeInventoryItems: OwnerInventoryItemDto[] = structuredClone(
  MOCK_OWNER_INVENTORY_ITEMS,
);
export const runtimeInventoryTransactions: OwnerInventoryTransactionDto[] =
  structuredClone(MOCK_OWNER_INVENTORY_TRANSACTIONS);
export const runtimePayments: OwnerPaymentRecordDto[] =
  structuredClone(MOCK_OWNER_PAYMENTS);
export const runtimeExpenses: OwnerExpenseRecordDto[] =
  structuredClone(MOCK_OWNER_EXPENSES);
export const runtimeServiceRequests: OwnerServiceRequestDto[] = structuredClone(
  MOCK_OWNER_SERVICE_REQUESTS,
);
export const runtimePropertyMealConfigs: OwnerPropertyMealConfigDto[] =
  structuredClone(MOCK_PROPERTY_MEAL_CONFIGS);
export const runtimeMealSchedules: OwnerMealScheduleEntryDto[] =
  structuredClone(MOCK_OWNER_MEAL_SCHEDULES);
export const runtimeMealPlans: OwnerMealPlanDto[] =
  structuredClone(MOCK_OWNER_MEAL_PLANS);
export const runtimeMealSubscriptions: OwnerMealSubscriptionDto[] =
  structuredClone(MOCK_OWNER_MEAL_SUBSCRIPTIONS);
export const runtimeMealAttendance: OwnerMealAttendanceDto[] = structuredClone(
  MOCK_OWNER_MEAL_ATTENDANCE,
);
export const runtimeProperties: PropertySummaryDto[] =
  structuredClone(MOCK_PROPERTIES);
export const runtimeMasters: DynamicMasterOptionDto[] =
  structuredClone(MOCK_MASTERS);
export const runtimePropertySettings: OwnerPropertySettingsDto[] =
  structuredClone(MOCK_PROPERTY_SETTINGS);
export const runtimeGeneralPreferencesByOrg: Record<
  EntityId,
  OwnerGeneralPreferencesDto
> = structuredClone(MOCK_GENERAL_PREFERENCES_BY_ORG);
export const runtimeOperationalSettings: OwnerOperationalSettingsDto[] =
  structuredClone(MOCK_OPERATIONAL_SETTINGS);
export const runtimeNotificationPreferencesByOrg: Record<
  EntityId,
  OwnerNotificationPreferencesDto
> = structuredClone(MOCK_NOTIFICATION_PREFERENCES_BY_ORG);
export const runtimeSettingsAuditLog: OwnerSettingsAuditEntryDto[] =
  structuredClone(MOCK_SETTINGS_AUDIT_LOG);
export const runtimeCmsHomepageByOrg: Record<
  EntityId,
  CmsHomepageContentRecordDto
> = structuredClone(MOCK_CMS_HOMEPAGE_RECORDS_BY_ORG);
export const runtimeCmsProperties: CmsPropertyContentRecordDto[] =
  structuredClone(MOCK_CMS_PROPERTY_RECORDS);
export const runtimeCmsAuditLog: CmsAuditEntryDto[] =
  structuredClone(MOCK_CMS_AUDIT_LOG);
export type ActiveDemoAccountKind =
  | "ORG_MEMBER"
  | "RESIDENT"
  | "PLATFORM_ADMIN"
  | "NONE";

export interface RuntimeActiveSessionState {
  accountKind: ActiveDemoAccountKind;
  userId: string | null;
  orgId: string | null;
  membershipId: string | null;
  residentId: string | null;
  activePropertyId: string | null;
  isPlatformSuperAdmin: boolean;
  sessionOrigin: "DEFAULT_DEMO" | "EXPLICIT_SWITCH" | "LOGGED_OUT";
}

export function createDefaultRuntimeActiveSessionState(): RuntimeActiveSessionState {
  return {
    accountKind: "ORG_MEMBER",
    userId: "usr_owner_01",
    orgId: "org_sunrise_01",
    membershipId: "mem_sunrise_owner_01",
    residentId: null,
    activePropertyId: "prop_saltlake_01",
    isPlatformSuperAdmin: false,
    sessionOrigin: "DEFAULT_DEMO",
  };
}

export const runtimeActiveSessionState: RuntimeActiveSessionState =
  createDefaultRuntimeActiveSessionState();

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

function replaceRecordContents<T>(
  target: Record<string, T>,
  next: Record<string, T>,
): void {
  for (const key of Object.keys(target)) {
    delete target[key];
  }
  for (const [key, value] of Object.entries(next)) {
    target[key] = value;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeParseArray<T>(raw: string | null): T[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((item) => isPlainObject(item)) as T[];
  } catch {
    return null;
  }
}

function safeParseObject<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isPlainObject(parsed) ? (parsed as T) : null;
  } catch {
    return null;
  }
}

function getBrowserStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function resolveOrgIdFromMaps(
  candidateOrgId: unknown,
  candidatePropertyId: unknown,
  validOrgIds: Set<string>,
  propertyOrgMap: Map<string, string>,
): EntityId {
  if (typeof candidateOrgId === "string" && validOrgIds.has(candidateOrgId)) {
    return candidateOrgId;
  }
  if (
    typeof candidatePropertyId === "string" &&
    propertyOrgMap.has(candidatePropertyId)
  ) {
    return propertyOrgMap.get(candidatePropertyId)!;
  }
  return DEFAULT_DEMO_ORG_ID;
}

function normalizeOrgScopedArray<
  T extends { orgId?: unknown; propertyId?: unknown },
>(
  items: T[],
  validOrgIds: Set<string>,
  propertyOrgMap: Map<string, string>,
): Array<T & { orgId: EntityId }> {
  return items.map((item) => ({
    ...item,
    orgId: resolveOrgIdFromMaps(
      item.orgId,
      item.propertyId,
      validOrgIds,
      propertyOrgMap,
    ),
  }));
}

function mergeAdditionalSeedItemsByKey<T>(
  existing: T[],
  seeds: T[],
  getKey: (item: T) => string,
  includePredicate?: (seed: T) => boolean,
): T[] {
  const seen = new Set(existing.map(getKey));
  const merged = [...existing];
  for (const seed of seeds) {
    const key = getKey(seed);
    if (!seen.has(key) && (!includePredicate || includePredicate(seed))) {
      merged.push(structuredClone(seed));
      seen.add(key);
    }
  }
  return merged;
}

function buildOrgAndPropertyLookup(): {
  validOrgIds: Set<string>;
  propertyOrgMap: Map<string, string>;
} {
  const validOrgIds = new Set(runtimeOrganizations.map((o) => o.id));
  if (!validOrgIds.has(DEFAULT_DEMO_ORG_ID)) {
    validOrgIds.add(DEFAULT_DEMO_ORG_ID);
  }
  const propertyOrgMap = new Map<string, string>();
  for (const prop of MOCK_PROPERTIES) {
    propertyOrgMap.set(prop.id, prop.orgId);
  }
  for (const prop of runtimeProperties) {
    if (prop.orgId) {
      propertyOrgMap.set(prop.id, prop.orgId);
    }
  }
  return { validOrgIds, propertyOrgMap };
}

function hydrateV2FromStorage(storage: StorageLike): void {
  const rawOrgs = safeParseArray<OrganizationDto>(
    storage.getItem(STORAGE_KEYS.organizations),
  );
  if (rawOrgs) {
    replaceArrayContents(
      runtimeOrganizations,
      mergeAdditionalSeedItemsByKey(
        rawOrgs,
        MOCK_ORGANIZATIONS,
        (o) => o.id,
      ),
    );
  }

  const rawMemberships = safeParseArray<OrgMembershipDto>(
    storage.getItem(STORAGE_KEYS.orgMemberships),
  );
  if (rawMemberships) {
    replaceArrayContents(
      runtimeOrgMemberships,
      mergeAdditionalSeedItemsByKey(
        rawMemberships,
        MOCK_ORG_MEMBERSHIPS,
        (m) => m.membershipId,
      ),
    );
  }

  const validOrgIds = new Set(runtimeOrganizations.map((o) => o.id));
  const rawProps = safeParseArray<PropertySummaryDto>(
    storage.getItem(STORAGE_KEYS.properties),
  );
  if (rawProps) {
    const normalizedProps = rawProps.map((prop) => ({
      ...prop,
      orgId: validOrgIds.has(prop.orgId) ? prop.orgId : DEFAULT_DEMO_ORG_ID,
    }));
    replaceArrayContents(
      runtimeProperties,
      mergeAdditionalSeedItemsByKey(normalizedProps, MOCK_PROPERTIES, (p) => p.id),
    );
  }

  const { propertyOrgMap } = buildOrgAndPropertyLookup();

  const arrayHydrations: Array<{
    key: string;
    target: Array<{ orgId: EntityId; propertyId?: EntityId }>;
  }> = [
    { key: STORAGE_KEYS.rooms, target: runtimeRooms },
    { key: STORAGE_KEYS.bookings, target: runtimeBookings },
    { key: STORAGE_KEYS.inquiries, target: runtimePublicInquiries },
    { key: STORAGE_KEYS.residents, target: runtimeResidents },
    { key: STORAGE_KEYS.staff, target: runtimeStaff },
    { key: STORAGE_KEYS.inventoryItems, target: runtimeInventoryItems },
    {
      key: STORAGE_KEYS.inventoryTransactions,
      target: runtimeInventoryTransactions,
    },
    { key: STORAGE_KEYS.payments, target: runtimePayments },
    { key: STORAGE_KEYS.expenses, target: runtimeExpenses },
    { key: STORAGE_KEYS.serviceRequests, target: runtimeServiceRequests },
    { key: STORAGE_KEYS.mealConfigs, target: runtimePropertyMealConfigs },
    { key: STORAGE_KEYS.mealSchedules, target: runtimeMealSchedules },
    { key: STORAGE_KEYS.mealPlans, target: runtimeMealPlans },
    { key: STORAGE_KEYS.mealSubscriptions, target: runtimeMealSubscriptions },
    { key: STORAGE_KEYS.mealAttendance, target: runtimeMealAttendance },
    { key: STORAGE_KEYS.masters, target: runtimeMasters },
    { key: STORAGE_KEYS.propertySettings, target: runtimePropertySettings },
    { key: STORAGE_KEYS.operationalSettings, target: runtimeOperationalSettings },
    { key: STORAGE_KEYS.settingsAudit, target: runtimeSettingsAuditLog },
    { key: STORAGE_KEYS.cmsProperties, target: runtimeCmsProperties },
    { key: STORAGE_KEYS.cmsAudit, target: runtimeCmsAuditLog },
    {
      key: STORAGE_KEYS.residentMoveOutRequests,
      target: runtimeResidentMoveOutRequests,
    },
    {
      key: STORAGE_KEYS.residentMealRequests,
      target: runtimeResidentMealRequests,
    },
    { key: STORAGE_KEYS.onboardingRecords, target: runtimeOnboardingRecords },
    {
      key: STORAGE_KEYS.residentRenewalRequests,
      target: runtimeResidentRenewalRequests,
    },
  ];

  for (const entry of arrayHydrations) {
    const parsed = safeParseArray<Record<string, unknown>>(
      storage.getItem(entry.key),
    );
    if (parsed) {
      replaceArrayContents(
        entry.target,
        normalizeOrgScopedArray(
          parsed as Array<{ orgId?: unknown; propertyId?: unknown }>,
          validOrgIds,
          propertyOrgMap,
        ) as typeof entry.target,
      );
    }
  }

  normalizeLegacyServiceRequestMetadata(runtimeServiceRequests);

  const rawGenPrefsByOrg = safeParseObject<
    Record<string, OwnerGeneralPreferencesDto>
  >(storage.getItem(STORAGE_KEYS.generalPreferencesByOrg));
  if (rawGenPrefsByOrg) {
    for (const [orgKey, prefs] of Object.entries(rawGenPrefsByOrg)) {
      if (isPlainObject(prefs)) {
        runtimeGeneralPreferencesByOrg[orgKey] = {
          ...getGeneralPreferencesForOrg(orgKey),
          ...prefs,
          orgId: typeof prefs.orgId === "string" && prefs.orgId ? prefs.orgId : orgKey,
        };
      }
    }
  }

  const rawNotifByOrg = safeParseObject<
    Record<string, OwnerNotificationPreferencesDto>
  >(storage.getItem(STORAGE_KEYS.notificationPreferencesByOrg));
  if (rawNotifByOrg) {
    for (const [orgKey, prefs] of Object.entries(rawNotifByOrg)) {
      if (isPlainObject(prefs)) {
        runtimeNotificationPreferencesByOrg[orgKey] = {
          ...getNotificationPreferencesForOrg(orgKey),
          ...prefs,
          orgId: typeof prefs.orgId === "string" && prefs.orgId ? prefs.orgId : orgKey,
        };
      }
    }
  }

  const rawCmsHomeByOrg = safeParseObject<
    Record<string, CmsHomepageContentRecordDto>
  >(storage.getItem(STORAGE_KEYS.cmsHomepageByOrg));
  if (rawCmsHomeByOrg) {
    for (const [orgKey, rec] of Object.entries(rawCmsHomeByOrg)) {
      if (isPlainObject(rec) && rec.draft && rec.published) {
        runtimeCmsHomepageByOrg[orgKey] = {
          ...rec,
          orgId: typeof rec.orgId === "string" && rec.orgId ? rec.orgId : orgKey,
        };
      }
    }
  }

  const rawActiveSession = safeParseObject<Partial<RuntimeActiveSessionState>>(
    storage.getItem(STORAGE_KEYS.activeSession),
  );
  if (rawActiveSession && typeof rawActiveSession.accountKind === "string") {
    const allowedKinds: ActiveDemoAccountKind[] = [
      "ORG_MEMBER",
      "RESIDENT",
      "PLATFORM_ADMIN",
      "NONE",
    ];
    if (allowedKinds.includes(rawActiveSession.accountKind as ActiveDemoAccountKind)) {
      runtimeActiveSessionState.accountKind =
        rawActiveSession.accountKind as ActiveDemoAccountKind;
      runtimeActiveSessionState.userId =
        typeof rawActiveSession.userId === "string" ? rawActiveSession.userId : null;
      runtimeActiveSessionState.orgId =
        typeof rawActiveSession.orgId === "string" ? rawActiveSession.orgId : null;
      runtimeActiveSessionState.membershipId =
        typeof rawActiveSession.membershipId === "string"
          ? rawActiveSession.membershipId
          : null;
      runtimeActiveSessionState.residentId =
        typeof rawActiveSession.residentId === "string"
          ? rawActiveSession.residentId
          : null;
      runtimeActiveSessionState.activePropertyId =
        typeof rawActiveSession.activePropertyId === "string"
          ? rawActiveSession.activePropertyId
          : null;
      runtimeActiveSessionState.isPlatformSuperAdmin = Boolean(
        rawActiveSession.isPlatformSuperAdmin,
      );
      runtimeActiveSessionState.sessionOrigin =
        rawActiveSession.sessionOrigin === "EXPLICIT_SWITCH" ||
        rawActiveSession.sessionOrigin === "LOGGED_OUT"
          ? rawActiveSession.sessionOrigin
          : "DEFAULT_DEMO";
    }
  }

  const rawActiveResId = storage.getItem(STORAGE_KEYS.activeResidentId);
  if (rawActiveResId !== null) {
    runtimeResidentSessionState.activeResidentId =
      rawActiveResId === "__NULL__" ? null : rawActiveResId;
  }
}

function hasAnyLegacyV1Data(storage: StorageLike): boolean {
  return Object.values(LEGACY_V1_STORAGE_KEYS).some(
    (key) => storage.getItem(key) !== null,
  );
}

function migrateLegacyV1ToV2(storage: StorageLike): void {
  const validOrgIds = new Set(runtimeOrganizations.map((o) => o.id));

  const legacyProps = safeParseArray<Partial<PropertySummaryDto>>(
    storage.getItem(LEGACY_V1_STORAGE_KEYS.properties),
  );
  if (legacyProps) {
    const normalized = legacyProps
      .filter((p) => typeof p.id === "string" && p.id.length > 0)
      .map((prop) => {
        const seedMatch = MOCK_PROPERTIES.find((m) => m.id === prop.id);
        return {
          ...(seedMatch ?? {}),
          ...prop,
          orgId:
            typeof prop.orgId === "string" && validOrgIds.has(prop.orgId)
              ? prop.orgId
              : seedMatch?.orgId ?? DEFAULT_DEMO_ORG_ID,
        } as PropertySummaryDto;
      });
    replaceArrayContents(
      runtimeProperties,
      mergeAdditionalSeedItemsByKey(normalized, MOCK_PROPERTIES, (p) => p.id),
    );
  }

  const { propertyOrgMap } = buildOrgAndPropertyLookup();

  const legacyRooms = safeParseArray<RoomCatalogItemDto>(
    storage.getItem(LEGACY_V1_STORAGE_KEYS.rooms),
  );
  if (legacyRooms) {
    const migratedRooms = normalizeOrgScopedArray(
      legacyRooms,
      validOrgIds,
      propertyOrgMap,
    );
    replaceArrayContents(
      runtimeRooms,
      mergeAdditionalSeedItemsByKey(
        migratedRooms,
        MOCK_ROOMS,
        (r) => r.id,
        (seed) => seed.orgId !== DEFAULT_DEMO_ORG_ID,
      ),
    );
  }

  const legacyStaff = safeParseArray<OwnerStaffMemberDto>(
    storage.getItem(LEGACY_V1_STORAGE_KEYS.staff),
  );
  if (legacyStaff) {
    const migratedStaff = normalizeOrgScopedArray(
      legacyStaff,
      validOrgIds,
      propertyOrgMap,
    );
    replaceArrayContents(
      runtimeStaff,
      mergeAdditionalSeedItemsByKey(
        migratedStaff,
        MOCK_OWNER_STAFF,
        (s) => s.id,
        (seed) => seed.orgId !== DEFAULT_DEMO_ORG_ID,
      ),
    );
  }

  const legacyMasters = safeParseArray<DynamicMasterOptionDto>(
    storage.getItem(LEGACY_V1_STORAGE_KEYS.masters),
  );
  if (legacyMasters) {
    const migratedMasters = normalizeOrgScopedArray(
      legacyMasters,
      validOrgIds,
      propertyOrgMap,
    );
    replaceArrayContents(
      runtimeMasters,
      mergeAdditionalSeedItemsByKey(
        migratedMasters,
        MOCK_MASTERS,
        (m) => m.id,
        (seed) => seed.orgId !== DEFAULT_DEMO_ORG_ID,
      ),
    );
  }

  const legacyPropSettings = safeParseArray<OwnerPropertySettingsDto>(
    storage.getItem(LEGACY_V1_STORAGE_KEYS.propertySettings),
  );
  if (legacyPropSettings) {
    const migratedPropSettings = normalizeOrgScopedArray(
      legacyPropSettings,
      validOrgIds,
      propertyOrgMap,
    );
    replaceArrayContents(
      runtimePropertySettings,
      mergeAdditionalSeedItemsByKey(
        migratedPropSettings,
        MOCK_PROPERTY_SETTINGS,
        (s) => s.propertyId,
        (seed) => seed.orgId !== DEFAULT_DEMO_ORG_ID,
      ),
    );
  }

  const legacyOpSettings = safeParseArray<OwnerOperationalSettingsDto>(
    storage.getItem(LEGACY_V1_STORAGE_KEYS.operationalSettings),
  );
  if (legacyOpSettings) {
    const migratedOpSettings = normalizeOrgScopedArray(
      legacyOpSettings,
      validOrgIds,
      propertyOrgMap,
    );
    replaceArrayContents(
      runtimeOperationalSettings,
      mergeAdditionalSeedItemsByKey(
        migratedOpSettings,
        MOCK_OPERATIONAL_SETTINGS,
        (s) => s.propertyId,
        (seed) => seed.orgId !== DEFAULT_DEMO_ORG_ID,
      ),
    );
  }

  const legacyMealConfigs = safeParseArray<OwnerPropertyMealConfigDto>(
    storage.getItem(LEGACY_V1_STORAGE_KEYS.mealConfigs),
  );
  if (legacyMealConfigs) {
    const migratedMealConfigs = normalizeOrgScopedArray(
      legacyMealConfigs,
      validOrgIds,
      propertyOrgMap,
    );
    replaceArrayContents(
      runtimePropertyMealConfigs,
      mergeAdditionalSeedItemsByKey(
        migratedMealConfigs,
        MOCK_PROPERTY_MEAL_CONFIGS,
        (c) => c.propertyId,
        (seed) => seed.orgId !== DEFAULT_DEMO_ORG_ID,
      ),
    );
  }

  const simpleArrayMappings: Array<{
    legacyKey: string;
    target: Array<{ orgId: EntityId; propertyId?: EntityId }>;
  }> = [
    { legacyKey: LEGACY_V1_STORAGE_KEYS.bookings, target: runtimeBookings },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.inquiries,
      target: runtimePublicInquiries,
    },
    { legacyKey: LEGACY_V1_STORAGE_KEYS.residents, target: runtimeResidents },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.inventoryItems,
      target: runtimeInventoryItems,
    },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.inventoryTransactions,
      target: runtimeInventoryTransactions,
    },
    { legacyKey: LEGACY_V1_STORAGE_KEYS.payments, target: runtimePayments },
    { legacyKey: LEGACY_V1_STORAGE_KEYS.expenses, target: runtimeExpenses },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.serviceRequests,
      target: runtimeServiceRequests,
    },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.mealSchedules,
      target: runtimeMealSchedules,
    },
    { legacyKey: LEGACY_V1_STORAGE_KEYS.mealPlans, target: runtimeMealPlans },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.mealSubscriptions,
      target: runtimeMealSubscriptions,
    },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.mealAttendance,
      target: runtimeMealAttendance,
    },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.settingsAudit,
      target: runtimeSettingsAuditLog,
    },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.cmsProperties,
      target: runtimeCmsProperties,
    },
    { legacyKey: LEGACY_V1_STORAGE_KEYS.cmsAudit, target: runtimeCmsAuditLog },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.residentMoveOutRequests,
      target: runtimeResidentMoveOutRequests,
    },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.residentMealRequests,
      target: runtimeResidentMealRequests,
    },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.onboardingRecords,
      target: runtimeOnboardingRecords,
    },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.residentRenewalRequests,
      target: runtimeResidentRenewalRequests,
    },
  ];

  for (const mapping of simpleArrayMappings) {
    const parsed = safeParseArray<Record<string, unknown>>(
      storage.getItem(mapping.legacyKey),
    );
    if (parsed) {
      replaceArrayContents(
        mapping.target,
        normalizeOrgScopedArray(
          parsed as Array<{ orgId?: unknown; propertyId?: unknown }>,
          validOrgIds,
          propertyOrgMap,
        ) as typeof mapping.target,
      );
    }
  }

  // Migrate singleton General Preferences -> org-keyed record
  const legacyGenPrefs = safeParseObject<Partial<OwnerGeneralPreferencesDto>>(
    storage.getItem(LEGACY_V1_STORAGE_KEYS.generalPreferences),
  );
  if (legacyGenPrefs) {
    const orgId =
      typeof legacyGenPrefs.orgId === "string" && validOrgIds.has(legacyGenPrefs.orgId)
        ? legacyGenPrefs.orgId
        : DEFAULT_DEMO_ORG_ID;
    runtimeGeneralPreferencesByOrg[orgId] = {
      ...getGeneralPreferencesForOrg(orgId),
      ...legacyGenPrefs,
      orgId,
    };
  }

  // Migrate singleton Notification Preferences -> org-keyed record
  const legacyNotifPrefs =
    safeParseObject<Partial<OwnerNotificationPreferencesDto>>(
      storage.getItem(LEGACY_V1_STORAGE_KEYS.notificationPreferences),
    );
  if (legacyNotifPrefs) {
    const orgId =
      typeof legacyNotifPrefs.orgId === "string" &&
      validOrgIds.has(legacyNotifPrefs.orgId)
        ? legacyNotifPrefs.orgId
        : DEFAULT_DEMO_ORG_ID;
    runtimeNotificationPreferencesByOrg[orgId] = {
      ...getNotificationPreferencesForOrg(orgId),
      ...legacyNotifPrefs,
      orgId,
    };
  }

  // Migrate singleton CMS Homepage -> org-keyed record
  const legacyCmsHomepage =
    safeParseObject<Partial<CmsHomepageContentRecordDto>>(
      storage.getItem(LEGACY_V1_STORAGE_KEYS.cmsHomepage),
    );
  if (legacyCmsHomepage && legacyCmsHomepage.draft && legacyCmsHomepage.published) {
    const orgId =
      typeof legacyCmsHomepage.orgId === "string" &&
      validOrgIds.has(legacyCmsHomepage.orgId)
        ? legacyCmsHomepage.orgId
        : DEFAULT_DEMO_ORG_ID;
    runtimeCmsHomepageByOrg[orgId] = {
      ...getCmsHomepageForOrg(orgId),
      ...legacyCmsHomepage,
      orgId,
    } as CmsHomepageContentRecordDto;
  }

  const legacyActiveResId = storage.getItem(
    LEGACY_V1_STORAGE_KEYS.activeResidentId,
  );
  if (legacyActiveResId !== null) {
    runtimeResidentSessionState.activeResidentId =
      legacyActiveResId === "__NULL__" ? null : legacyActiveResId;
  }
}

function writeAllV2Snapshot(storage: StorageLike): void {
  try {
    storage.setItem(
      STORAGE_KEYS.organizations,
      JSON.stringify(runtimeOrganizations),
    );
    storage.setItem(
      STORAGE_KEYS.orgMemberships,
      JSON.stringify(runtimeOrgMemberships),
    );
    storage.setItem(STORAGE_KEYS.rooms, JSON.stringify(runtimeRooms));
    storage.setItem(STORAGE_KEYS.bookings, JSON.stringify(runtimeBookings));
    storage.setItem(
      STORAGE_KEYS.inquiries,
      JSON.stringify(runtimePublicInquiries),
    );
    storage.setItem(STORAGE_KEYS.residents, JSON.stringify(runtimeResidents));
    storage.setItem(STORAGE_KEYS.staff, JSON.stringify(runtimeStaff));
    storage.setItem(
      STORAGE_KEYS.inventoryItems,
      JSON.stringify(runtimeInventoryItems),
    );
    storage.setItem(
      STORAGE_KEYS.inventoryTransactions,
      JSON.stringify(runtimeInventoryTransactions),
    );
    storage.setItem(STORAGE_KEYS.payments, JSON.stringify(runtimePayments));
    storage.setItem(STORAGE_KEYS.expenses, JSON.stringify(runtimeExpenses));
    storage.setItem(
      STORAGE_KEYS.serviceRequests,
      JSON.stringify(runtimeServiceRequests),
    );
    storage.setItem(
      STORAGE_KEYS.mealConfigs,
      JSON.stringify(runtimePropertyMealConfigs),
    );
    storage.setItem(
      STORAGE_KEYS.mealSchedules,
      JSON.stringify(runtimeMealSchedules),
    );
    storage.setItem(STORAGE_KEYS.mealPlans, JSON.stringify(runtimeMealPlans));
    storage.setItem(
      STORAGE_KEYS.mealSubscriptions,
      JSON.stringify(runtimeMealSubscriptions),
    );
    storage.setItem(
      STORAGE_KEYS.mealAttendance,
      JSON.stringify(runtimeMealAttendance),
    );
    storage.setItem(STORAGE_KEYS.properties, JSON.stringify(runtimeProperties));
    storage.setItem(STORAGE_KEYS.masters, JSON.stringify(runtimeMasters));
    storage.setItem(
      STORAGE_KEYS.propertySettings,
      JSON.stringify(runtimePropertySettings),
    );
    storage.setItem(
      STORAGE_KEYS.generalPreferencesByOrg,
      JSON.stringify(runtimeGeneralPreferencesByOrg),
    );
    storage.setItem(
      STORAGE_KEYS.operationalSettings,
      JSON.stringify(runtimeOperationalSettings),
    );
    storage.setItem(
      STORAGE_KEYS.notificationPreferencesByOrg,
      JSON.stringify(runtimeNotificationPreferencesByOrg),
    );
    storage.setItem(
      STORAGE_KEYS.settingsAudit,
      JSON.stringify(runtimeSettingsAuditLog),
    );
    storage.setItem(
      STORAGE_KEYS.cmsHomepageByOrg,
      JSON.stringify(runtimeCmsHomepageByOrg),
    );
    storage.setItem(
      STORAGE_KEYS.cmsProperties,
      JSON.stringify(runtimeCmsProperties),
    );
    storage.setItem(STORAGE_KEYS.cmsAudit, JSON.stringify(runtimeCmsAuditLog));
    storage.setItem(
      STORAGE_KEYS.activeSession,
      JSON.stringify(runtimeActiveSessionState),
    );
    storage.setItem(
      STORAGE_KEYS.activeResidentId,
      runtimeResidentSessionState.activeResidentId ?? "__NULL__",
    );
    storage.setItem(
      STORAGE_KEYS.residentMoveOutRequests,
      JSON.stringify(runtimeResidentMoveOutRequests),
    );
    storage.setItem(
      STORAGE_KEYS.residentMealRequests,
      JSON.stringify(runtimeResidentMealRequests),
    );
    storage.setItem(
      STORAGE_KEYS.onboardingRecords,
      JSON.stringify(runtimeOnboardingRecords),
    );
    storage.setItem(
      STORAGE_KEYS.residentRenewalRequests,
      JSON.stringify(runtimeResidentRenewalRequests),
    );
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage quota or serialization issues in restricted environments
  }
}

export function migrateOrHydrateStorage(storage: StorageLike): void {
  try {
    const version = storage.getItem(STORAGE_KEYS.schemaVersion);
    if (version === STORAGE_SCHEMA_VERSION) {
      hydrateV2FromStorage(storage);
      return;
    }

    if (hasAnyLegacyV1Data(storage)) {
      migrateLegacyV1ToV2(storage);
      writeAllV2Snapshot(storage);
      return;
    }

    // Fresh v2 storage (or v2 keys already written without schemaVersion tag)
    hydrateV2FromStorage(storage);
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage quota or serialization issues in restricted environments
  }
}

export function hydrateRuntimeStore(storageOverride?: StorageLike): void {
  if (storageOverride) {
    migrateOrHydrateStorage(storageOverride);
    return;
  }
  if (hasHydratedSession) return;
  const storage = getBrowserStorage();
  if (!storage) return;
  hasHydratedSession = true;
  migrateOrHydrateStorage(storage);
}

/**
 * Resets in-memory store to deterministic seed defaults (intended exclusively for automated tests).
 */
let persistenceFailureHookForTests: ((storeName: string) => void) | null = null;

export function setPersistenceFailureHookForTests(
  hook: ((storeName: string) => void) | null,
): void {
  persistenceFailureHookForTests = hook;
}

function assertPersistenceHealthy(storeName: string): void {
  if (persistenceFailureHookForTests) {
    persistenceFailureHookForTests(storeName);
  }
}

export function resetRuntimeStoreFromSeedForTests(): void {
  persistenceFailureHookForTests = null;
  hasHydratedSession = false;
  replaceArrayContents(runtimeOrganizations, structuredClone(MOCK_ORGANIZATIONS));
  replaceArrayContents(runtimeOrgMemberships, structuredClone(MOCK_ORG_MEMBERSHIPS));
  replaceArrayContents(runtimeRooms, structuredClone(MOCK_ROOMS));
  replaceArrayContents(runtimeBookings, structuredClone(MOCK_OWNER_BOOKINGS));
  replaceArrayContents(
    runtimePublicInquiries,
    structuredClone(MOCK_OWNER_PUBLIC_INQUIRIES),
  );
  replaceArrayContents(runtimeResidents, structuredClone(MOCK_OWNER_RESIDENTS));
  replaceArrayContents(runtimeStaff, structuredClone(MOCK_OWNER_STAFF));
  replaceArrayContents(
    runtimeInventoryItems,
    structuredClone(MOCK_OWNER_INVENTORY_ITEMS),
  );
  replaceArrayContents(
    runtimeInventoryTransactions,
    structuredClone(MOCK_OWNER_INVENTORY_TRANSACTIONS),
  );
  replaceArrayContents(runtimePayments, structuredClone(MOCK_OWNER_PAYMENTS));
  replaceArrayContents(runtimeExpenses, structuredClone(MOCK_OWNER_EXPENSES));
  replaceArrayContents(
    runtimeServiceRequests,
    structuredClone(MOCK_OWNER_SERVICE_REQUESTS),
  );
  replaceArrayContents(
    runtimePropertyMealConfigs,
    structuredClone(MOCK_PROPERTY_MEAL_CONFIGS),
  );
  replaceArrayContents(
    runtimeMealSchedules,
    structuredClone(MOCK_OWNER_MEAL_SCHEDULES),
  );
  replaceArrayContents(runtimeMealPlans, structuredClone(MOCK_OWNER_MEAL_PLANS));
  replaceArrayContents(
    runtimeMealSubscriptions,
    structuredClone(MOCK_OWNER_MEAL_SUBSCRIPTIONS),
  );
  replaceArrayContents(
    runtimeMealAttendance,
    structuredClone(MOCK_OWNER_MEAL_ATTENDANCE),
  );
  replaceArrayContents(runtimeProperties, structuredClone(MOCK_PROPERTIES));
  replaceArrayContents(runtimeMasters, structuredClone(MOCK_MASTERS));
  replaceArrayContents(
    runtimePropertySettings,
    structuredClone(MOCK_PROPERTY_SETTINGS),
  );
  replaceRecordContents(
    runtimeGeneralPreferencesByOrg,
    structuredClone(MOCK_GENERAL_PREFERENCES_BY_ORG),
  );
  replaceArrayContents(
    runtimeOperationalSettings,
    structuredClone(MOCK_OPERATIONAL_SETTINGS),
  );
  replaceRecordContents(
    runtimeNotificationPreferencesByOrg,
    structuredClone(MOCK_NOTIFICATION_PREFERENCES_BY_ORG),
  );
  replaceArrayContents(
    runtimeSettingsAuditLog,
    structuredClone(MOCK_SETTINGS_AUDIT_LOG),
  );
  replaceRecordContents(
    runtimeCmsHomepageByOrg,
    structuredClone(MOCK_CMS_HOMEPAGE_RECORDS_BY_ORG),
  );
  replaceArrayContents(
    runtimeCmsProperties,
    structuredClone(MOCK_CMS_PROPERTY_RECORDS),
  );
  replaceArrayContents(runtimeCmsAuditLog, structuredClone(MOCK_CMS_AUDIT_LOG));
  Object.assign(
    runtimeActiveSessionState,
    createDefaultRuntimeActiveSessionState(),
  );
  runtimeResidentSessionState.activeResidentId = "res_1001";
  replaceArrayContents(runtimeResidentMoveOutRequests, []);
  replaceArrayContents(runtimeResidentMealRequests, []);
  replaceArrayContents(runtimeOnboardingRecords, []);
  replaceArrayContents(runtimeResidentRenewalRequests, []);
}

export function getGeneralPreferencesForOrg(
  orgId: EntityId = DEFAULT_DEMO_ORG_ID,
): OwnerGeneralPreferencesDto {
  if (runtimeGeneralPreferencesByOrg[orgId]) {
    return runtimeGeneralPreferencesByOrg[orgId];
  }
  const fallback = structuredClone(
    MOCK_GENERAL_PREFERENCES_BY_ORG[orgId] ??
      MOCK_GENERAL_PREFERENCES_BY_ORG[DEFAULT_DEMO_ORG_ID],
  );
  fallback.orgId = orgId;
  runtimeGeneralPreferencesByOrg[orgId] = fallback;
  return fallback;
}

export function getNotificationPreferencesForOrg(
  orgId: EntityId = DEFAULT_DEMO_ORG_ID,
): OwnerNotificationPreferencesDto {
  if (runtimeNotificationPreferencesByOrg[orgId]) {
    return runtimeNotificationPreferencesByOrg[orgId];
  }
  const fallback = structuredClone(
    MOCK_NOTIFICATION_PREFERENCES_BY_ORG[orgId] ??
      MOCK_NOTIFICATION_PREFERENCES_BY_ORG[DEFAULT_DEMO_ORG_ID],
  );
  fallback.orgId = orgId;
  runtimeNotificationPreferencesByOrg[orgId] = fallback;
  return fallback;
}

export function normalizeLegacyServiceRequestMetadata(
  requests: OwnerServiceRequestDto[],
): void {
  for (const sr of requests) {
    if (!sr.createdByKind) {
      sr.createdByKind = "OWNER";
    }
    if (Array.isArray(sr.activityLog)) {
      for (const act of sr.activityLog) {
        if (!act.authorKind) {
          act.authorKind = act.entryType === "WORK_NOTE" ? "STAFF" : "OWNER";
        }
        if (!act.visibility) {
          act.visibility =
            act.entryType === "WORK_NOTE"
              ? "INTERNAL_ONLY"
              : "RESIDENT_VISIBLE";
        }
      }
    }
  }
}

export function getCmsHomepageForOrg(
  orgId: EntityId = DEFAULT_DEMO_ORG_ID,
): CmsHomepageContentRecordDto {
  if (runtimeCmsHomepageByOrg[orgId]) {
    return runtimeCmsHomepageByOrg[orgId];
  }
  const seeded = MOCK_CMS_HOMEPAGE_RECORDS_BY_ORG[orgId];
  if (seeded) {
    const copy = structuredClone(seeded);
    copy.orgId = orgId;
    runtimeCmsHomepageByOrg[orgId] = copy;
    return copy;
  }
  // Neutral unpublished draft baseline for any non-seeded organization (never inherit Sunrise published content)
  const template = structuredClone(
    MOCK_CMS_HOMEPAGE_RECORDS_BY_ORG[DEFAULT_DEMO_ORG_ID],
  );
  const orgName =
    runtimeOrganizations.find((o) => o.id === orgId)?.name ?? "Managed PG Residence";
  template.orgId = orgId;
  template.publicationStatus = "DRAFT";
  template.hasUnpublishedDraftChanges = true;
  template.draft.hero.headline = `${orgName} Residences`;
  template.published.hero.headline = `${orgName} Residences`;
  template.seoDraft.metaTitle = `${orgName} | StayNest`;
  template.seoPublished.metaTitle = `${orgName} | StayNest`;
  delete template.lastPublishedAtIso;
  runtimeCmsHomepageByOrg[orgId] = template;
  return template;
}

export function persistRuntimeOrganizations(): void {
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(
      STORAGE_KEYS.organizations,
      JSON.stringify(runtimeOrganizations),
    );
    storage.setItem(
      STORAGE_KEYS.orgMemberships,
      JSON.stringify(runtimeOrgMemberships),
    );
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeRooms(): void {
  assertPersistenceHealthy("persistRuntimeRooms");
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.rooms, JSON.stringify(runtimeRooms));
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeBookings(): void {
  assertPersistenceHealthy("persistRuntimeBookings");
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.bookings, JSON.stringify(runtimeBookings));
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeInquiries(): void {
  assertPersistenceHealthy("persistRuntimeInquiries");
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(
      STORAGE_KEYS.inquiries,
      JSON.stringify(runtimePublicInquiries),
    );
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeResidents(): void {
  assertPersistenceHealthy("persistRuntimeResidents");
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.residents, JSON.stringify(runtimeResidents));
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeStaff(): void {
  assertPersistenceHealthy("persistRuntimeStaff");
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.staff, JSON.stringify(runtimeStaff));
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeInventory(): void {
  assertPersistenceHealthy("persistRuntimeInventory");
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(
      STORAGE_KEYS.inventoryItems,
      JSON.stringify(runtimeInventoryItems),
    );
    storage.setItem(
      STORAGE_KEYS.inventoryTransactions,
      JSON.stringify(runtimeInventoryTransactions),
    );
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeFinance(): void {
  assertPersistenceHealthy("persistRuntimeFinance");
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.payments, JSON.stringify(runtimePayments));
    storage.setItem(STORAGE_KEYS.expenses, JSON.stringify(runtimeExpenses));
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeServiceRequests(): void {
  assertPersistenceHealthy("persistRuntimeServiceRequests");
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(
      STORAGE_KEYS.serviceRequests,
      JSON.stringify(runtimeServiceRequests),
    );
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeMeals(): void {
  assertPersistenceHealthy("persistRuntimeMeals");
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(
      STORAGE_KEYS.mealConfigs,
      JSON.stringify(runtimePropertyMealConfigs),
    );
    storage.setItem(
      STORAGE_KEYS.mealSchedules,
      JSON.stringify(runtimeMealSchedules),
    );
    storage.setItem(STORAGE_KEYS.mealPlans, JSON.stringify(runtimeMealPlans));
    storage.setItem(
      STORAGE_KEYS.mealSubscriptions,
      JSON.stringify(runtimeMealSubscriptions),
    );
    storage.setItem(
      STORAGE_KEYS.mealAttendance,
      JSON.stringify(runtimeMealAttendance),
    );
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeSettings(): void {
  assertPersistenceHealthy("persistRuntimeSettings");
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.properties, JSON.stringify(runtimeProperties));
    storage.setItem(STORAGE_KEYS.masters, JSON.stringify(runtimeMasters));
    storage.setItem(
      STORAGE_KEYS.propertySettings,
      JSON.stringify(runtimePropertySettings),
    );
    storage.setItem(
      STORAGE_KEYS.generalPreferencesByOrg,
      JSON.stringify(runtimeGeneralPreferencesByOrg),
    );
    storage.setItem(
      STORAGE_KEYS.operationalSettings,
      JSON.stringify(runtimeOperationalSettings),
    );
    storage.setItem(
      STORAGE_KEYS.notificationPreferencesByOrg,
      JSON.stringify(runtimeNotificationPreferencesByOrg),
    );
    storage.setItem(
      STORAGE_KEYS.settingsAudit,
      JSON.stringify(runtimeSettingsAuditLog),
    );
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeCms(): void {
  assertPersistenceHealthy("persistRuntimeCms");
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(
      STORAGE_KEYS.cmsHomepageByOrg,
      JSON.stringify(runtimeCmsHomepageByOrg),
    );
    storage.setItem(
      STORAGE_KEYS.cmsProperties,
      JSON.stringify(runtimeCmsProperties),
    );
    storage.setItem(STORAGE_KEYS.cmsAudit, JSON.stringify(runtimeCmsAuditLog));
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeActiveSession(storageOverride?: StorageLike): void {
  const storage = storageOverride ?? getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(
      STORAGE_KEYS.activeSession,
      JSON.stringify(runtimeActiveSessionState),
    );
    storage.setItem(
      STORAGE_KEYS.activeResidentId,
      runtimeResidentSessionState.activeResidentId ?? "__NULL__",
    );
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeResidentSession(storageOverride?: StorageLike): void {
  const storage = storageOverride ?? getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(
      STORAGE_KEYS.activeSession,
      JSON.stringify(runtimeActiveSessionState),
    );
    storage.setItem(
      STORAGE_KEYS.activeResidentId,
      runtimeResidentSessionState.activeResidentId ?? "__NULL__",
    );
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeResidentRequests(): void {
  assertPersistenceHealthy("persistRuntimeResidentRequests");
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(
      STORAGE_KEYS.residentMoveOutRequests,
      JSON.stringify(runtimeResidentMoveOutRequests),
    );
    storage.setItem(
      STORAGE_KEYS.residentMealRequests,
      JSON.stringify(runtimeResidentMealRequests),
    );
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeOnboardingRecords(): void {
  assertPersistenceHealthy("persistRuntimeOnboardingRecords");
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(
      STORAGE_KEYS.onboardingRecords,
      JSON.stringify(runtimeOnboardingRecords),
    );
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function persistRuntimeRenewalRequests(): void {
  assertPersistenceHealthy("persistRuntimeRenewalRequests");
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(
      STORAGE_KEYS.residentRenewalRequests,
      JSON.stringify(runtimeResidentRenewalRequests),
    );
    storage.setItem(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
  } catch {
    // Ignore storage issues
  }
}

export function getPropertyRoomCategoryOptions(
  property: PropertySummaryDto,
): OwnerRoomCategoryOptionDto[] {
  const optionsById = new Map<string, OwnerRoomCategoryOptionDto>();
  const ext = MOCK_PROPERTY_DETAIL_EXTENSIONS[property.slug];
  if (ext) {
    for (const rc of ext.roomCategories) {
      const sharingMaster = runtimeMasters.find(
        (m) =>
          m.orgId === property.orgId &&
          m.group === "ROOM_CATEGORY" &&
          m.label.toLowerCase() === rc.sharingLabel.toLowerCase(),
      );
      const coolingMaster = runtimeMasters.find(
        (m) =>
          m.orgId === property.orgId &&
          m.group === "COOLING_TYPE" &&
          m.label.toLowerCase() === rc.coolingLabel.toLowerCase(),
      );
      optionsById.set(rc.id, {
        id: rc.id,
        orgId: property.orgId,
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
      });
    }
  }

  for (const room of runtimeRooms) {
    if (room.orgId !== property.orgId || room.propertyId !== property.id) continue;
    if (!room.roomCategoryId || optionsById.has(room.roomCategoryId)) continue;
    const catName =
      room.roomCategoryName?.trim() || `${room.categoryLabel} ${room.coolingLabel}`;
    const occupancyMode = room.occupancyMode ?? "PER_BED";
    optionsById.set(room.roomCategoryId, {
      id: room.roomCategoryId,
      orgId: property.orgId,
      propertyId: property.id,
      slug: catName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, ""),
      name: catName,
      sharingCode: room.categoryCode,
      sharingLabel: room.categoryLabel,
      coolingCode: room.coolingCode,
      coolingLabel: room.coolingLabel,
      occupancyMode,
      monthlyRent: room.monthlyRent,
      securityDeposit: room.depositAmount,
      billingIntervalLabel:
        occupancyMode === "EXCLUSIVE_ROOM" ? "per room / month" : "per bed / month",
    });
  }

  return [...optionsById.values()];
}

export function recalculateRoomAvailableCount(room: RoomCatalogItemDto): void {
  room.availableBedCount = room.beds.filter((b) => b.state === "AVAILABLE").length;
}
