import { siteSeoConfig } from "@/lib/config/seo";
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
  PublicHomepageContentDto,
  ResidentMoveOutRequestDto,
  ResidentRenewalRequestDto,
  RoomCatalogItemDto,
  StoredResidentMealRequestRecord,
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

export function createLoggedOutRuntimeActiveSessionState(): RuntimeActiveSessionState {
  return {
    accountKind: "NONE",
    userId: null,
    orgId: null,
    membershipId: null,
    residentId: null,
    activePropertyId: null,
    isPlatformSuperAdmin: false,
    sessionOrigin: "LOGGED_OUT",
  };
}

export const runtimeActiveSessionState: RuntimeActiveSessionState =
  createDefaultRuntimeActiveSessionState();

export const runtimeResidentSessionState: { activeResidentId: string | null } = {
  activeResidentId: null,
};
export const runtimeResidentMoveOutRequests: ResidentMoveOutRequestDto[] = [];
export const runtimeResidentMealRequests: StoredResidentMealRequestRecord[] = [];
export const runtimeOnboardingRecords: OwnerOnboardingRecordDto[] = [];
export const runtimeResidentRenewalRequests: ResidentRenewalRequestDto[] = [];

export interface PersistenceDiagnosticRecord {
  storeName: string;
  operation: "hydrate" | "migrate" | "persist";
  message: string;
  timestampIso: string;
}

export interface PersistenceHealthStatus {
  healthy: boolean;
  lastError: PersistenceDiagnosticRecord | null;
  warnings: string[];
}

const persistenceDiagnosticsState: {
  lastError: PersistenceDiagnosticRecord | null;
  warnings: string[];
} = {
  lastError: null,
  warnings: [],
};

export function getPersistenceHealthStatus(): PersistenceHealthStatus {
  return {
    healthy:
      persistenceDiagnosticsState.lastError === null &&
      persistenceDiagnosticsState.warnings.length === 0,
    lastError: persistenceDiagnosticsState.lastError
      ? { ...persistenceDiagnosticsState.lastError }
      : null,
    warnings: [...persistenceDiagnosticsState.warnings],
  };
}

export function clearPersistenceDiagnosticsForTests(): void {
  persistenceDiagnosticsState.lastError = null;
  persistenceDiagnosticsState.warnings = [];
}

function recordPersistenceWarning(message: string): void {
  if (!persistenceDiagnosticsState.warnings.includes(message)) {
    persistenceDiagnosticsState.warnings.push(message);
  }
}

function recordPersistenceFailure(
  storeName: string,
  operation: "hydrate" | "migrate" | "persist",
  error: unknown,
): string {
  const message =
    error instanceof Error && error.message
      ? error.message
      : `Unexpected storage failure in ${storeName}.`;
  persistenceDiagnosticsState.lastError = {
    storeName,
    operation,
    message,
    timestampIso: new Date().toISOString(),
  };
  return message;
}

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

function safeParseArray<T>(
  raw: string | null,
  keyLabel = "array_store",
): T[] | null {
  if (raw === null) return null;
  if (!raw.trim()) {
    recordPersistenceWarning(`Ignored empty payload for ${keyLabel}.`);
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      recordPersistenceWarning(`Malformed non-array storage payload for ${keyLabel}; using safe defaults.`);
      return null;
    }
    const objects = parsed.filter((item) => isPlainObject(item)) as T[];
    if (objects.length !== parsed.length) {
      recordPersistenceWarning(
        `Quarantined ${parsed.length - objects.length} non-object item(s) while hydrating ${keyLabel}.`,
      );
    }
    return objects;
  } catch {
    recordPersistenceWarning(`Malformed JSON payload in ${keyLabel}; using safe defaults.`);
    return null;
  }
}

function safeParseObject<T>(
  raw: string | null,
  keyLabel = "object_store",
): T | null {
  if (raw === null) return null;
  if (!raw.trim()) {
    recordPersistenceWarning(`Ignored empty object payload for ${keyLabel}.`);
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) {
      recordPersistenceWarning(`Malformed non-object payload for ${keyLabel}; using safe defaults.`);
      return null;
    }
    return parsed as T;
  } catch {
    recordPersistenceWarning(`Malformed JSON payload in ${keyLabel}; using safe defaults.`);
    return null;
  }
}

function getBrowserStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch (error) {
    recordPersistenceFailure("browserStorage", "hydrate", error);
    return null;
  }
}

function filterAndValidateV2OrgScopedArray<
  T extends { orgId?: unknown; propertyId?: unknown },
>(
  items: T[],
  storeLabel: string,
  validOrgIds: Set<string>,
  propertyOrgMap: Map<string, string>,
): Array<T & { orgId: EntityId }> {
  const validItems: Array<T & { orgId: EntityId }> = [];
  for (const item of items) {
    if (typeof item.orgId !== "string" || !validOrgIds.has(item.orgId)) {
      recordPersistenceWarning(
        `Quarantined ${storeLabel} record missing valid orgId during hydration.`,
      );
      continue;
    }
    if (typeof item.propertyId === "string" && item.propertyId.trim().length > 0) {
      const mappedOrg = propertyOrgMap.get(item.propertyId);
      if (!mappedOrg || mappedOrg !== item.orgId) {
        recordPersistenceWarning(
          `Quarantined ${storeLabel} record for property "${item.propertyId}" due to org mismatch.`,
        );
        continue;
      }
    }
    validItems.push(item as T & { orgId: EntityId });
  }
  return validItems;
}

function isAuthenticLegacyOrgLevelRecord(
  item: Record<string, unknown>,
  kind?: "MASTER" | "SETTINGS_AUDIT" | "CMS_AUDIT",
): boolean {
  if (kind === "MASTER") {
    return typeof item.group === "string" && item.group.trim().length > 0 &&
      typeof item.code === "string" && item.code.trim().length > 0;
  }
  if (kind === "SETTINGS_AUDIT") {
    return (
      item.scope === "ORGANIZATION" ||
      item.scope === "PREFERENCES" ||
      item.scope === "MASTERS"
    );
  }
  if (kind === "CMS_AUDIT") {
    return item.scope === "HOMEPAGE";
  }
  return false;
}

function normalizeLegacyV1OrgScopedArray<
  T extends { orgId?: unknown; propertyId?: unknown },
>(
  items: T[],
  storeLabel: string,
  validOrgIds: Set<string>,
  propertyOrgMap: Map<string, string>,
  options?: {
    allowOrgLevelWithoutPropertyId?: boolean;
    orgLevelKind?: "MASTER" | "SETTINGS_AUDIT" | "CMS_AUDIT";
  },
): Array<T & { orgId: EntityId }> {
  const migrated: Array<T & { orgId: EntityId }> = [];
  for (const item of items) {
    const hasExplicitOrg = typeof item.orgId === "string" && item.orgId.trim().length > 0;
    const hasProperty = typeof item.propertyId === "string" && item.propertyId.trim().length > 0;

    let resolvedOrgId: EntityId | null = null;
    if (hasExplicitOrg) {
      if (!validOrgIds.has(item.orgId as string)) {
        recordPersistenceWarning(
          `Dropped legacy ${storeLabel} record with unknown orgId "${String(item.orgId)}".`,
        );
        continue;
      }
      resolvedOrgId = item.orgId as EntityId;
    } else if (hasProperty) {
      const propOrg = propertyOrgMap.get(item.propertyId as string);
      if (!propOrg) {
        recordPersistenceWarning(
          `Dropped legacy ${storeLabel} record with unmapped propertyId "${String(item.propertyId)}".`,
        );
        continue;
      }
      resolvedOrgId = propOrg;
    } else if (
      options?.allowOrgLevelWithoutPropertyId &&
      isAuthenticLegacyOrgLevelRecord(
        item as Record<string, unknown>,
        options.orgLevelKind,
      )
    ) {
      // Explicit rule for authentic pre-multi-org organization-level entities (masters & org-scoped audits)
      resolvedOrgId = DEFAULT_DEMO_ORG_ID;
    } else {
      recordPersistenceWarning(
        `Quarantined ambiguous legacy ${storeLabel} record missing both orgId and propertyId.`,
      );
      continue;
    }

    if (hasProperty) {
      const propOrg = propertyOrgMap.get(item.propertyId as string);
      if (!propOrg || propOrg !== resolvedOrgId) {
        recordPersistenceWarning(
          `Dropped legacy ${storeLabel} record due to propertyId/orgId mismatch.`,
        );
        continue;
      }
    }

    migrated.push({
      ...item,
      orgId: resolvedOrgId,
    });
  }
  return migrated;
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
  const propertyOrgMap = new Map<string, string>();
  for (const prop of MOCK_PROPERTIES) {
    propertyOrgMap.set(prop.id, prop.orgId);
  }
  for (const prop of runtimeProperties) {
    if (prop.orgId && validOrgIds.has(prop.orgId)) {
      propertyOrgMap.set(prop.id, prop.orgId);
    }
  }
  return { validOrgIds, propertyOrgMap };
}

function buildNeutralGeneralPreferences(
  orgId: EntityId,
): OwnerGeneralPreferencesDto {
  return {
    orgId,
    defaultReportPeriod: "THIS_MONTH",
    dateFormat: "DD MMM YYYY",
    currencyDisplay: "INR_SYMBOL",
    defaultTablePageSize: 10,
    compactTables: false,
    showDemoBadges: true,
    updatedAtIso: new Date().toISOString(),
    updatedBy: "System Default",
    isDemoMock: true,
  };
}

function buildNeutralNotificationPreferences(
  orgId: EntityId,
): OwnerNotificationPreferencesDto {
  return {
    orgId,
    bookingAlerts: false,
    paymentAlerts: false,
    serviceRequestAlerts: false,
    lowStockAlerts: false,
    mealAlerts: false,
    deliveryModeLabel:
      "Demo session preference only — email, SMS, and WhatsApp gateways are not connected in Phase 03.",
    updatedAtIso: new Date().toISOString(),
    updatedBy: "System Default",
    isDemoMock: true,
  };
}

function buildNeutralCmsHomepage(orgId: EntityId): CmsHomepageContentRecordDto {
  const orgName =
    runtimeOrganizations.find((o) => o.id === orgId)?.name ??
    "Managed PG Residence";
  const heroTitle = `${orgName} Residences`;
  const neutralPublicContent: PublicHomepageContentDto = {
    hero: {
      eyebrow: "MANAGED PG & CO-LIVING",
      headline: heroTitle,
      subheadline:
        "Configure your organization's public accommodation showcase draft before publishing.",
      primaryCtaLabel: "Explore Properties",
      primaryCtaHref: "/properties",
      secondaryCtaLabel: "Contact Residence Desk",
      secondaryCtaHref: "/contact",
      heroImage: {
        src: "/images/properties/hero-suite.png",
        alt: `${orgName} furnished room preview`,
        width: 1200,
        height: 900,
      },
    },
    benefits: {
      eyebrow: "RESIDENCE EXPERIENCE",
      heading: "Managed living built for everyday clarity",
      subheading: "Customize highlights and resident facilities in Website & CMS.",
      items: [],
    },
    howItWorks: {
      eyebrow: "3-STEP DISCOVERY",
      heading: "How booking inquiries work",
      subheading: "Browse listings, inspect room categories, and submit your stay inquiry.",
      steps: [],
    },
    cta: {
      eyebrow: "GET STARTED",
      headline: "Ready to explore rooms?",
      description: "Browse published residence details or reach out for availability.",
      primaryCtaLabel: "Explore Properties",
      primaryCtaHref: "/properties",
      secondaryCtaLabel: "Contact Team",
      secondaryCtaHref: "/contact",
    },
    demoContact: {
      label: "Demo Contact Placeholder (Edit before publishing)",
      email: "desk@example.test",
      phone: "+91 00000 00000 (Demo)",
      address: "Configured per property",
    },
  };

  return {
    orgId,
    publicationStatus: "DRAFT",
    hasUnpublishedDraftChanges: true,
    draft: structuredClone(neutralPublicContent),
    published: structuredClone(neutralPublicContent),
    seoDraft: {
      metaTitle: `${orgName} | ${siteSeoConfig.siteName}`,
      metaDescription: `Explore accommodations managed by ${orgName} on StayNest.`,
      ogImageSrc: siteSeoConfig.defaultOgImage,
    },
    seoPublished: {
      metaTitle: `${orgName} | ${siteSeoConfig.siteName}`,
      metaDescription: `Explore accommodations managed by ${orgName} on StayNest.`,
      ogImageSrc: siteSeoConfig.defaultOgImage,
    },
    lastSavedAtIso: new Date().toISOString(),
    updatedBy: "System Default",
  };
}

function hydrateV2FromStorage(storage: StorageLike): void {
  const rawOrgs = safeParseArray<OrganizationDto>(
    storage.getItem(STORAGE_KEYS.organizations),
    STORAGE_KEYS.organizations,
  );
  if (rawOrgs) {
    const validRawOrgs = rawOrgs.filter((o) => {
      const ok = typeof o.id === "string" && o.id.trim().length > 0;
      if (!ok) {
        recordPersistenceWarning("Quarantined organization record missing id.");
      }
      return ok;
    });
    replaceArrayContents(
      runtimeOrganizations,
      mergeAdditionalSeedItemsByKey(
        validRawOrgs,
        MOCK_ORGANIZATIONS,
        (o) => o.id,
      ),
    );
  }

  const validOrgIds = new Set(runtimeOrganizations.map((o) => o.id));

  const rawMemberships = safeParseArray<OrgMembershipDto>(
    storage.getItem(STORAGE_KEYS.orgMemberships),
    STORAGE_KEYS.orgMemberships,
  );
  if (rawMemberships) {
    const validMemberships = rawMemberships.filter((m) => {
      const ok =
        typeof m.membershipId === "string" &&
        typeof m.orgId === "string" &&
        validOrgIds.has(m.orgId);
      if (!ok) {
        recordPersistenceWarning("Quarantined membership record with invalid orgId.");
      }
      return ok;
    });
    replaceArrayContents(
      runtimeOrgMemberships,
      mergeAdditionalSeedItemsByKey(
        validMemberships,
        MOCK_ORG_MEMBERSHIPS,
        (m) => m.membershipId,
      ),
    );
  }

  const rawProps = safeParseArray<PropertySummaryDto>(
    storage.getItem(STORAGE_KEYS.properties),
    STORAGE_KEYS.properties,
  );
  if (rawProps) {
    const validProps = rawProps.filter((prop) => {
      const ok =
        typeof prop.id === "string" &&
        typeof prop.orgId === "string" &&
        validOrgIds.has(prop.orgId);
      if (!ok) {
        recordPersistenceWarning(
          `Quarantined property "${String(prop.id ?? "unknown")}" with missing or unknown orgId.`,
        );
      }
      return ok;
    });
    replaceArrayContents(
      runtimeProperties,
      mergeAdditionalSeedItemsByKey(validProps, MOCK_PROPERTIES, (p) => p.id),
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
      entry.key,
    );
    if (parsed) {
      replaceArrayContents(
        entry.target,
        filterAndValidateV2OrgScopedArray(
          parsed as Array<{ orgId?: unknown; propertyId?: unknown }>,
          entry.key,
          validOrgIds,
          propertyOrgMap,
        ) as typeof entry.target,
      );
    }
  }

  normalizeLegacyServiceRequestMetadata(runtimeServiceRequests);

  const rawGenPrefsByOrg = safeParseObject<
    Record<string, OwnerGeneralPreferencesDto>
  >(
    storage.getItem(STORAGE_KEYS.generalPreferencesByOrg),
    STORAGE_KEYS.generalPreferencesByOrg,
  );
  if (rawGenPrefsByOrg) {
    for (const [orgKey, prefs] of Object.entries(rawGenPrefsByOrg)) {
      if (!validOrgIds.has(orgKey) || !isPlainObject(prefs)) {
        recordPersistenceWarning(`Quarantined general preferences for invalid org "${orgKey}".`);
        continue;
      }
      if (prefs.orgId && prefs.orgId !== orgKey) {
        recordPersistenceWarning(`Quarantined general preferences due to orgId mismatch (${orgKey}).`);
        continue;
      }
      runtimeGeneralPreferencesByOrg[orgKey] = {
        ...getGeneralPreferencesForOrg(orgKey),
        ...prefs,
        orgId: orgKey,
      };
    }
  }

  const rawNotifByOrg = safeParseObject<
    Record<string, OwnerNotificationPreferencesDto>
  >(
    storage.getItem(STORAGE_KEYS.notificationPreferencesByOrg),
    STORAGE_KEYS.notificationPreferencesByOrg,
  );
  if (rawNotifByOrg) {
    for (const [orgKey, prefs] of Object.entries(rawNotifByOrg)) {
      if (!validOrgIds.has(orgKey) || !isPlainObject(prefs)) {
        recordPersistenceWarning(`Quarantined notification preferences for invalid org "${orgKey}".`);
        continue;
      }
      if (prefs.orgId && prefs.orgId !== orgKey) {
        recordPersistenceWarning(`Quarantined notification preferences due to orgId mismatch (${orgKey}).`);
        continue;
      }
      runtimeNotificationPreferencesByOrg[orgKey] = {
        ...getNotificationPreferencesForOrg(orgKey),
        ...prefs,
        orgId: orgKey,
      };
    }
  }

  const rawCmsHomeByOrg = safeParseObject<
    Record<string, CmsHomepageContentRecordDto>
  >(
    storage.getItem(STORAGE_KEYS.cmsHomepageByOrg),
    STORAGE_KEYS.cmsHomepageByOrg,
  );
  if (rawCmsHomeByOrg) {
    for (const [orgKey, rec] of Object.entries(rawCmsHomeByOrg)) {
      if (!validOrgIds.has(orgKey) || !isPlainObject(rec) || !rec.draft || !rec.published) {
        recordPersistenceWarning(`Quarantined CMS homepage record for invalid org "${orgKey}".`);
        continue;
      }
      if (rec.orgId && rec.orgId !== orgKey) {
        recordPersistenceWarning(`Quarantined CMS homepage due to orgId mismatch (${orgKey}).`);
        continue;
      }
      runtimeCmsHomepageByOrg[orgKey] = {
        ...rec,
        orgId: orgKey,
      };
    }
  }

  const rawActiveSessionString = storage.getItem(STORAGE_KEYS.activeSession);
  const rawActiveSession = safeParseObject<Partial<RuntimeActiveSessionState>>(
    rawActiveSessionString,
    STORAGE_KEYS.activeSession,
  );
  if (rawActiveSessionString !== null) {
    const allowedKinds: ActiveDemoAccountKind[] = [
      "ORG_MEMBER",
      "RESIDENT",
      "PLATFORM_ADMIN",
      "NONE",
    ];
    const kind = rawActiveSession?.accountKind;
    const isValidShape =
      Boolean(rawActiveSession) &&
      typeof kind === "string" &&
      allowedKinds.includes(kind as ActiveDemoAccountKind);

    let shapeConsistent = isValidShape;
    if (shapeConsistent && rawActiveSession) {
      if (kind === "ORG_MEMBER") {
        shapeConsistent =
          typeof rawActiveSession.userId === "string" &&
          typeof rawActiveSession.orgId === "string" &&
          validOrgIds.has(rawActiveSession.orgId) &&
          typeof rawActiveSession.membershipId === "string" &&
          !rawActiveSession.residentId &&
          !rawActiveSession.isPlatformSuperAdmin;
      } else if (kind === "RESIDENT") {
        shapeConsistent =
          typeof rawActiveSession.userId === "string" &&
          typeof rawActiveSession.orgId === "string" &&
          validOrgIds.has(rawActiveSession.orgId) &&
          typeof rawActiveSession.residentId === "string" &&
          !rawActiveSession.membershipId &&
          !rawActiveSession.isPlatformSuperAdmin;
      } else if (kind === "PLATFORM_ADMIN") {
        shapeConsistent =
          typeof rawActiveSession.userId === "string" &&
          Boolean(rawActiveSession.isPlatformSuperAdmin) &&
          !rawActiveSession.membershipId &&
          !rawActiveSession.residentId;
      }
    }

    if (!shapeConsistent || !rawActiveSession) {
      // Fail closed on corrupted or tampered persisted session state (never inherit DEFAULT_DEMO_ORG_ID)
      recordPersistenceWarning(
        "Persisted session payload failed validation; reset session to logged-out state.",
      );
      Object.assign(
        runtimeActiveSessionState,
        createLoggedOutRuntimeActiveSessionState(),
      );
      runtimeResidentSessionState.activeResidentId = null;
    } else {
      runtimeActiveSessionState.accountKind = kind as ActiveDemoAccountKind;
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
      runtimeResidentSessionState.activeResidentId =
        kind === "RESIDENT" ? runtimeActiveSessionState.residentId : null;
    }
  } else {
    const rawActiveResId = storage.getItem(STORAGE_KEYS.activeResidentId);
    if (rawActiveResId !== null) {
      const cleanId = rawActiveResId === "__NULL__" ? null : rawActiveResId;
      if (cleanId && runtimeResidents.some((r) => r.id === cleanId)) {
        runtimeResidentSessionState.activeResidentId = cleanId;
      } else {
        runtimeResidentSessionState.activeResidentId = null;
      }
    } else {
      runtimeResidentSessionState.activeResidentId =
        runtimeActiveSessionState.accountKind === "RESIDENT"
          ? runtimeActiveSessionState.residentId
          : null;
    }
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
    LEGACY_V1_STORAGE_KEYS.properties,
  );
  if (legacyProps) {
    const normalized: PropertySummaryDto[] = [];
    for (const prop of legacyProps) {
      if (typeof prop.id !== "string" || prop.id.length === 0) continue;
      const seedMatch = MOCK_PROPERTIES.find((m) => m.id === prop.id);
      let resolvedOrgId: EntityId | null = null;
      if (typeof prop.orgId === "string" && validOrgIds.has(prop.orgId)) {
        resolvedOrgId = prop.orgId;
      } else if (!prop.orgId && seedMatch) {
        resolvedOrgId = seedMatch.orgId;
      } else {
        recordPersistenceWarning(
          `Quarantined legacy v1 property "${prop.id}" with missing or invalid orgId.`,
        );
        continue;
      }
      normalized.push({
        ...(seedMatch ?? {}),
        ...prop,
        orgId: resolvedOrgId,
      } as PropertySummaryDto);
    }
    replaceArrayContents(
      runtimeProperties,
      mergeAdditionalSeedItemsByKey(normalized, MOCK_PROPERTIES, (p) => p.id),
    );
  }

  const { propertyOrgMap } = buildOrgAndPropertyLookup();

  const legacyRooms = safeParseArray<RoomCatalogItemDto>(
    storage.getItem(LEGACY_V1_STORAGE_KEYS.rooms),
    LEGACY_V1_STORAGE_KEYS.rooms,
  );
  if (legacyRooms) {
    const migratedRooms = normalizeLegacyV1OrgScopedArray(
      legacyRooms,
      LEGACY_V1_STORAGE_KEYS.rooms,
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
    LEGACY_V1_STORAGE_KEYS.staff,
  );
  if (legacyStaff) {
    const migratedStaff = normalizeLegacyV1OrgScopedArray(
      legacyStaff,
      LEGACY_V1_STORAGE_KEYS.staff,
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
    LEGACY_V1_STORAGE_KEYS.masters,
  );
  if (legacyMasters) {
    const migratedMasters = normalizeLegacyV1OrgScopedArray(
      legacyMasters,
      LEGACY_V1_STORAGE_KEYS.masters,
      validOrgIds,
      propertyOrgMap,
      { allowOrgLevelWithoutPropertyId: true, orgLevelKind: "MASTER" },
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
    LEGACY_V1_STORAGE_KEYS.propertySettings,
  );
  if (legacyPropSettings) {
    const migratedPropSettings = normalizeLegacyV1OrgScopedArray(
      legacyPropSettings,
      LEGACY_V1_STORAGE_KEYS.propertySettings,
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
    LEGACY_V1_STORAGE_KEYS.operationalSettings,
  );
  if (legacyOpSettings) {
    const migratedOpSettings = normalizeLegacyV1OrgScopedArray(
      legacyOpSettings,
      LEGACY_V1_STORAGE_KEYS.operationalSettings,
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
    LEGACY_V1_STORAGE_KEYS.mealConfigs,
  );
  if (legacyMealConfigs) {
    const migratedMealConfigs = normalizeLegacyV1OrgScopedArray(
      legacyMealConfigs,
      LEGACY_V1_STORAGE_KEYS.mealConfigs,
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
    allowOrgLevelWithoutPropertyId?: boolean;
    orgLevelKind?: "MASTER" | "SETTINGS_AUDIT" | "CMS_AUDIT";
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
      allowOrgLevelWithoutPropertyId: true,
      orgLevelKind: "SETTINGS_AUDIT",
    },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.cmsProperties,
      target: runtimeCmsProperties,
    },
    {
      legacyKey: LEGACY_V1_STORAGE_KEYS.cmsAudit,
      target: runtimeCmsAuditLog,
      allowOrgLevelWithoutPropertyId: true,
      orgLevelKind: "CMS_AUDIT",
    },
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
      mapping.legacyKey,
    );
    if (parsed) {
      replaceArrayContents(
        mapping.target,
        normalizeLegacyV1OrgScopedArray(
          parsed as Array<{ orgId?: unknown; propertyId?: unknown }>,
          mapping.legacyKey,
          validOrgIds,
          propertyOrgMap,
          {
            allowOrgLevelWithoutPropertyId: mapping.allowOrgLevelWithoutPropertyId,
            orgLevelKind: mapping.orgLevelKind,
          },
        ) as typeof mapping.target,
      );
    }
  }

  // Migrate singleton General Preferences -> org-keyed record (v1 was strictly single-tenant Sunrise)
  const legacyGenPrefs = safeParseObject<Partial<OwnerGeneralPreferencesDto>>(
    storage.getItem(LEGACY_V1_STORAGE_KEYS.generalPreferences),
    LEGACY_V1_STORAGE_KEYS.generalPreferences,
  );
  if (legacyGenPrefs) {
    const orgId =
      typeof legacyGenPrefs.orgId === "string"
        ? validOrgIds.has(legacyGenPrefs.orgId)
          ? legacyGenPrefs.orgId
          : null
        : DEFAULT_DEMO_ORG_ID;
    if (orgId) {
      runtimeGeneralPreferencesByOrg[orgId] = {
        ...getGeneralPreferencesForOrg(orgId),
        ...legacyGenPrefs,
        orgId,
      };
    } else {
      recordPersistenceWarning("Dropped legacy v1 general preferences with unknown orgId.");
    }
  }

  // Migrate singleton Notification Preferences -> org-keyed record
  const legacyNotifPrefs =
    safeParseObject<Partial<OwnerNotificationPreferencesDto>>(
      storage.getItem(LEGACY_V1_STORAGE_KEYS.notificationPreferences),
      LEGACY_V1_STORAGE_KEYS.notificationPreferences,
    );
  if (legacyNotifPrefs) {
    const orgId =
      typeof legacyNotifPrefs.orgId === "string"
        ? validOrgIds.has(legacyNotifPrefs.orgId)
          ? legacyNotifPrefs.orgId
          : null
        : DEFAULT_DEMO_ORG_ID;
    if (orgId) {
      runtimeNotificationPreferencesByOrg[orgId] = {
        ...getNotificationPreferencesForOrg(orgId),
        ...legacyNotifPrefs,
        orgId,
      };
    } else {
      recordPersistenceWarning("Dropped legacy v1 notification preferences with unknown orgId.");
    }
  }

  // Migrate singleton CMS Homepage -> org-keyed record
  const legacyCmsHomepage =
    safeParseObject<Partial<CmsHomepageContentRecordDto>>(
      storage.getItem(LEGACY_V1_STORAGE_KEYS.cmsHomepage),
      LEGACY_V1_STORAGE_KEYS.cmsHomepage,
    );
  if (legacyCmsHomepage && legacyCmsHomepage.draft && legacyCmsHomepage.published) {
    const orgId =
      typeof legacyCmsHomepage.orgId === "string"
        ? validOrgIds.has(legacyCmsHomepage.orgId)
          ? legacyCmsHomepage.orgId
          : null
        : DEFAULT_DEMO_ORG_ID;
    if (orgId) {
      runtimeCmsHomepageByOrg[orgId] = {
        ...getCmsHomepageForOrg(orgId),
        ...legacyCmsHomepage,
        orgId,
      } as CmsHomepageContentRecordDto;
    } else {
      recordPersistenceWarning("Dropped legacy v1 CMS homepage with unknown orgId.");
    }
  }

  const legacyActiveResId = storage.getItem(
    LEGACY_V1_STORAGE_KEYS.activeResidentId,
  );
  if (legacyActiveResId !== null) {
    const cleanId = legacyActiveResId === "__NULL__" ? null : legacyActiveResId;
    runtimeResidentSessionState.activeResidentId =
      cleanId && runtimeResidents.some((r) => r.id === cleanId) ? cleanId : null;
  }
}

function writeAllV2Snapshot(storage: StorageLike): void {
  persistStoreKeys(
    "writeAllV2Snapshot",
    [
      [STORAGE_KEYS.organizations, () => runtimeOrganizations],
      [STORAGE_KEYS.orgMemberships, () => runtimeOrgMemberships],
      [STORAGE_KEYS.rooms, () => runtimeRooms],
      [STORAGE_KEYS.bookings, () => runtimeBookings],
      [STORAGE_KEYS.inquiries, () => runtimePublicInquiries],
      [STORAGE_KEYS.residents, () => runtimeResidents],
      [STORAGE_KEYS.staff, () => runtimeStaff],
      [STORAGE_KEYS.inventoryItems, () => runtimeInventoryItems],
      [
        STORAGE_KEYS.inventoryTransactions,
        () => runtimeInventoryTransactions,
      ],
      [STORAGE_KEYS.payments, () => runtimePayments],
      [STORAGE_KEYS.expenses, () => runtimeExpenses],
      [STORAGE_KEYS.serviceRequests, () => runtimeServiceRequests],
      [STORAGE_KEYS.mealConfigs, () => runtimePropertyMealConfigs],
      [STORAGE_KEYS.mealSchedules, () => runtimeMealSchedules],
      [STORAGE_KEYS.mealPlans, () => runtimeMealPlans],
      [STORAGE_KEYS.mealSubscriptions, () => runtimeMealSubscriptions],
      [STORAGE_KEYS.mealAttendance, () => runtimeMealAttendance],
      [STORAGE_KEYS.properties, () => runtimeProperties],
      [STORAGE_KEYS.masters, () => runtimeMasters],
      [STORAGE_KEYS.propertySettings, () => runtimePropertySettings],
      [
        STORAGE_KEYS.generalPreferencesByOrg,
        () => runtimeGeneralPreferencesByOrg,
      ],
      [
        STORAGE_KEYS.operationalSettings,
        () => runtimeOperationalSettings,
      ],
      [
        STORAGE_KEYS.notificationPreferencesByOrg,
        () => runtimeNotificationPreferencesByOrg,
      ],
      [STORAGE_KEYS.settingsAudit, () => runtimeSettingsAuditLog],
      [STORAGE_KEYS.cmsHomepageByOrg, () => runtimeCmsHomepageByOrg],
      [STORAGE_KEYS.cmsProperties, () => runtimeCmsProperties],
      [STORAGE_KEYS.cmsAudit, () => runtimeCmsAuditLog],
      [STORAGE_KEYS.activeSession, () => runtimeActiveSessionState],
      [
        STORAGE_KEYS.activeResidentId,
        runtimeResidentSessionState.activeResidentId ?? "__NULL__",
      ],
      [
        STORAGE_KEYS.residentMoveOutRequests,
        () => runtimeResidentMoveOutRequests,
      ],
      [
        STORAGE_KEYS.residentMealRequests,
        () => runtimeResidentMealRequests,
      ],
      [STORAGE_KEYS.onboardingRecords, () => runtimeOnboardingRecords],
      [
        STORAGE_KEYS.residentRenewalRequests,
        () => runtimeResidentRenewalRequests,
      ],
    ],
    storage,
  );
}

export function migrateOrHydrateStorage(storage: StorageLike): void {
  try {
    const version = storage.getItem(STORAGE_KEYS.schemaVersion);
    if (version === STORAGE_SCHEMA_VERSION) {
      hydrateV2FromStorage(storage);
      return;
    }

    if (version !== null && version.trim().length > 0) {
      // Unsupported or corrupted storage schema version: fail closed and preserve in-memory seed baseline
      recordPersistenceFailure(
        "migrateOrHydrateStorage",
        "migrate",
        new Error(
          `Unsupported storage schema version "${version}". Expected schema version "${STORAGE_SCHEMA_VERSION}".`,
        ),
      );
      Object.assign(
        runtimeActiveSessionState,
        createLoggedOutRuntimeActiveSessionState(),
      );
      runtimeResidentSessionState.activeResidentId = null;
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
  } catch (error) {
    recordPersistenceFailure("migrateOrHydrateStorage", "hydrate", error);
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
  clearPersistenceDiagnosticsForTests();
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
  runtimeResidentSessionState.activeResidentId = null;
  replaceArrayContents(runtimeResidentMoveOutRequests, []);
  replaceArrayContents(runtimeResidentMealRequests, []);
  replaceArrayContents(runtimeOnboardingRecords, []);
  replaceArrayContents(runtimeResidentRenewalRequests, []);
}

export function getGeneralPreferencesForOrg(
  orgId: EntityId,
): OwnerGeneralPreferencesDto {
  const existing =
    runtimeGeneralPreferencesByOrg[orgId] ??
    MOCK_GENERAL_PREFERENCES_BY_ORG[orgId];
  if (existing) {
    return structuredClone({ ...existing, orgId });
  }
  return buildNeutralGeneralPreferences(orgId);
}

export function ensureGeneralPreferencesForOrg(
  orgId: EntityId,
): OwnerGeneralPreferencesDto {
  if (runtimeGeneralPreferencesByOrg[orgId]) {
    return runtimeGeneralPreferencesByOrg[orgId];
  }
  const initial = structuredClone(
    MOCK_GENERAL_PREFERENCES_BY_ORG[orgId] ??
      buildNeutralGeneralPreferences(orgId),
  );
  initial.orgId = orgId;
  runtimeGeneralPreferencesByOrg[orgId] = initial;
  return initial;
}

export function getNotificationPreferencesForOrg(
  orgId: EntityId,
): OwnerNotificationPreferencesDto {
  const existing =
    runtimeNotificationPreferencesByOrg[orgId] ??
    MOCK_NOTIFICATION_PREFERENCES_BY_ORG[orgId];
  if (existing) {
    return structuredClone({ ...existing, orgId });
  }
  return buildNeutralNotificationPreferences(orgId);
}

export function ensureNotificationPreferencesForOrg(
  orgId: EntityId,
): OwnerNotificationPreferencesDto {
  if (runtimeNotificationPreferencesByOrg[orgId]) {
    return runtimeNotificationPreferencesByOrg[orgId];
  }
  const initial = structuredClone(
    MOCK_NOTIFICATION_PREFERENCES_BY_ORG[orgId] ??
      buildNeutralNotificationPreferences(orgId),
  );
  initial.orgId = orgId;
  runtimeNotificationPreferencesByOrg[orgId] = initial;
  return initial;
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
  orgId: EntityId,
): CmsHomepageContentRecordDto {
  const existing =
    runtimeCmsHomepageByOrg[orgId] ?? MOCK_CMS_HOMEPAGE_RECORDS_BY_ORG[orgId];
  if (existing) {
    return structuredClone({ ...existing, orgId });
  }
  return buildNeutralCmsHomepage(orgId);
}

export function ensureCmsHomepageForOrg(
  orgId: EntityId,
): CmsHomepageContentRecordDto {
  if (runtimeCmsHomepageByOrg[orgId]) {
    return runtimeCmsHomepageByOrg[orgId];
  }
  const seeded = MOCK_CMS_HOMEPAGE_RECORDS_BY_ORG[orgId];
  const initial = seeded ? structuredClone(seeded) : buildNeutralCmsHomepage(orgId);
  initial.orgId = orgId;
  runtimeCmsHomepageByOrg[orgId] = initial;
  return initial;
}

type PersistEntrySpec = [string, string | (() => unknown)];

function persistStoreKeys(
  storeName: string,
  entries: PersistEntrySpec[],
  storageOverride?: StorageLike,
): void {
  let serializedEntries: Array<[string, string]>;
  try {
    assertPersistenceHealthy(storeName);
    serializedEntries = [
      ...entries.map(([key, spec]): [string, string] => [
        key,
        typeof spec === "function" ? JSON.stringify(spec()) : spec,
      ]),
      [STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION],
    ];
  } catch (error) {
    recordPersistenceFailure(storeName, "persist", error);
    throw error;
  }

  const storage = storageOverride ?? getBrowserStorage();
  if (!storage) return;

  const previousValues = new Map<string, string | null>();
  for (const [key] of serializedEntries) {
    previousValues.set(key, storage.getItem(key));
  }

  const writtenKeys: string[] = [];
  try {
    for (const [key, value] of serializedEntries) {
      storage.setItem(key, value);
      writtenKeys.push(key);
    }
  } catch (error) {
    const primaryMessage = recordPersistenceFailure(storeName, "persist", error);
    const failedRestoreKeys: string[] = [];
    for (let i = writtenKeys.length - 1; i >= 0; i--) {
      const key = writtenKeys[i]!;
      const prev = previousValues.get(key) ?? null;
      try {
        if (prev !== null) {
          storage.setItem(key, prev);
        } else if (
          "removeItem" in storage &&
          typeof (storage as { removeItem?: (k: string) => void }).removeItem ===
            "function"
        ) {
          (storage as { removeItem: (k: string) => void }).removeItem(key);
        }
      } catch (restoreErr) {
        const restoreMessage =
          restoreErr instanceof Error && restoreErr.message
            ? restoreErr.message
            : "Unknown restoration error";
        recordPersistenceWarning(
          `Rollback restoration failed for key "${key}" after write failure in ${storeName}: ${restoreMessage}`,
        );
        failedRestoreKeys.push(key);
      }
    }
    const suffix =
      failedRestoreKeys.length > 0
        ? ` (incomplete storage rollback on key(s): ${failedRestoreKeys.join(", ")})`
        : "";
    throw new Error(`Persistence failure in ${storeName}: ${primaryMessage}${suffix}`);
  }
}

export function persistRuntimeOrganizations(storageOverride?: StorageLike): void {
  persistStoreKeys(
    "persistRuntimeOrganizations",
    [
      [STORAGE_KEYS.organizations, () => runtimeOrganizations],
      [STORAGE_KEYS.orgMemberships, () => runtimeOrgMemberships],
    ],
    storageOverride,
  );
}

export function persistRuntimeRooms(storageOverride?: StorageLike): void {
  persistStoreKeys(
    "persistRuntimeRooms",
    [[STORAGE_KEYS.rooms, () => runtimeRooms]],
    storageOverride,
  );
}

export function persistRuntimeBookings(storageOverride?: StorageLike): void {
  persistStoreKeys(
    "persistRuntimeBookings",
    [[STORAGE_KEYS.bookings, () => runtimeBookings]],
    storageOverride,
  );
}

export function persistRuntimeInquiries(storageOverride?: StorageLike): void {
  persistStoreKeys(
    "persistRuntimeInquiries",
    [[STORAGE_KEYS.inquiries, () => runtimePublicInquiries]],
    storageOverride,
  );
}

export function persistRuntimeResidents(storageOverride?: StorageLike): void {
  persistStoreKeys(
    "persistRuntimeResidents",
    [[STORAGE_KEYS.residents, () => runtimeResidents]],
    storageOverride,
  );
}

export function persistRuntimeStaff(storageOverride?: StorageLike): void {
  persistStoreKeys(
    "persistRuntimeStaff",
    [[STORAGE_KEYS.staff, () => runtimeStaff]],
    storageOverride,
  );
}

export function persistRuntimeInventory(storageOverride?: StorageLike): void {
  persistStoreKeys(
    "persistRuntimeInventory",
    [
      [STORAGE_KEYS.inventoryItems, () => runtimeInventoryItems],
      [
        STORAGE_KEYS.inventoryTransactions,
        () => runtimeInventoryTransactions,
      ],
    ],
    storageOverride,
  );
}

export function persistRuntimeFinance(storageOverride?: StorageLike): void {
  persistStoreKeys(
    "persistRuntimeFinance",
    [
      [STORAGE_KEYS.payments, () => runtimePayments],
      [STORAGE_KEYS.expenses, () => runtimeExpenses],
    ],
    storageOverride,
  );
}

export function persistRuntimeServiceRequests(
  storageOverride?: StorageLike,
): void {
  persistStoreKeys(
    "persistRuntimeServiceRequests",
    [[STORAGE_KEYS.serviceRequests, () => runtimeServiceRequests]],
    storageOverride,
  );
}

export function persistRuntimeMeals(storageOverride?: StorageLike): void {
  persistStoreKeys(
    "persistRuntimeMeals",
    [
      [STORAGE_KEYS.mealConfigs, () => runtimePropertyMealConfigs],
      [STORAGE_KEYS.mealSchedules, () => runtimeMealSchedules],
      [STORAGE_KEYS.mealPlans, () => runtimeMealPlans],
      [STORAGE_KEYS.mealSubscriptions, () => runtimeMealSubscriptions],
      [STORAGE_KEYS.mealAttendance, () => runtimeMealAttendance],
    ],
    storageOverride,
  );
}

export function persistRuntimeSettings(storageOverride?: StorageLike): void {
  persistStoreKeys(
    "persistRuntimeSettings",
    [
      [STORAGE_KEYS.properties, () => runtimeProperties],
      [STORAGE_KEYS.masters, () => runtimeMasters],
      [STORAGE_KEYS.propertySettings, () => runtimePropertySettings],
      [
        STORAGE_KEYS.generalPreferencesByOrg,
        () => runtimeGeneralPreferencesByOrg,
      ],
      [
        STORAGE_KEYS.operationalSettings,
        () => runtimeOperationalSettings,
      ],
      [
        STORAGE_KEYS.notificationPreferencesByOrg,
        () => runtimeNotificationPreferencesByOrg,
      ],
      [STORAGE_KEYS.settingsAudit, () => runtimeSettingsAuditLog],
    ],
    storageOverride,
  );
}

export function persistRuntimeCms(storageOverride?: StorageLike): void {
  persistStoreKeys(
    "persistRuntimeCms",
    [
      [STORAGE_KEYS.cmsHomepageByOrg, () => runtimeCmsHomepageByOrg],
      [STORAGE_KEYS.cmsProperties, () => runtimeCmsProperties],
      [STORAGE_KEYS.cmsAudit, () => runtimeCmsAuditLog],
    ],
    storageOverride,
  );
}

export function persistRuntimeActiveSession(storageOverride?: StorageLike): void {
  persistStoreKeys(
    "persistRuntimeActiveSession",
    [
      [STORAGE_KEYS.activeSession, () => runtimeActiveSessionState],
      [
        STORAGE_KEYS.activeResidentId,
        runtimeResidentSessionState.activeResidentId ?? "__NULL__",
      ],
    ],
    storageOverride,
  );
}

export function persistRuntimeResidentSession(
  storageOverride?: StorageLike,
): void {
  persistStoreKeys(
    "persistRuntimeResidentSession",
    [
      [STORAGE_KEYS.activeSession, () => runtimeActiveSessionState],
      [
        STORAGE_KEYS.activeResidentId,
        runtimeResidentSessionState.activeResidentId ?? "__NULL__",
      ],
    ],
    storageOverride,
  );
}

export function persistRuntimeResidentRequests(
  storageOverride?: StorageLike,
): void {
  persistStoreKeys(
    "persistRuntimeResidentRequests",
    [
      [
        STORAGE_KEYS.residentMoveOutRequests,
        () => runtimeResidentMoveOutRequests,
      ],
      [
        STORAGE_KEYS.residentMealRequests,
        () => runtimeResidentMealRequests,
      ],
    ],
    storageOverride,
  );
}

export function persistRuntimeOnboardingRecords(
  storageOverride?: StorageLike,
): void {
  persistStoreKeys(
    "persistRuntimeOnboardingRecords",
    [[STORAGE_KEYS.onboardingRecords, () => runtimeOnboardingRecords]],
    storageOverride,
  );
}

export function persistRuntimeRenewalRequests(
  storageOverride?: StorageLike,
): void {
  persistStoreKeys(
    "persistRuntimeRenewalRequests",
    [
      [
        STORAGE_KEYS.residentRenewalRequests,
        () => runtimeResidentRenewalRequests,
      ],
    ],
    storageOverride,
  );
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
