import type {
  OwnerGeneralPreferencesDto,
  OwnerNotificationPreferencesDto,
  OwnerOperationalSettingsDto,
  OwnerPropertySettingsDto,
  OwnerSettingsAuditEntryDto,
} from "@/types/entities";

/**
 * Illustrative demo configuration defaults strictly scoped per property vs org-wide preferences.
 * Note: Synthetic demo emails/phones only; no external email/SMS notification delivery is wired.
 */
export const MOCK_PROPERTY_SETTINGS: OwnerPropertySettingsDto[] = [
  {
    propertyId: "prop_saltlake_01",
    propertyCode: "SN-SLK-01",
    slug: "sunrise-residency-salt-lake",
    orgId: "org_sunrise_01",
    name: "Sunrise Residency",
    propertyTypeCode: "PG_COLIVING",
    accommodationType: "LADIES",
    locality: "Salt Lake Sector V",
    city: "Kolkata",
    addressLine: "Plot DN-14, Street 18, Sector V, Salt Lake, Kolkata 700091",
    contactPhone: "9830101010",
    contactEmail: "desk.sunrise@sunriseliving.example",
    shortDescription:
      "Sunlit private and twin-sharing rooms within walking distance of Salt Lake IT hubs.",
    operatingStatus: "ACTIVE",
    published: true,
    updatedAtIso: "2026-12-01T09:00:00.000Z",
    updatedBy: "Vikram Chatterjee (Owner · Demo)",
    isDemoMock: true,
  },
  {
    propertyId: "prop_newtown_02",
    propertyCode: "SN-NWT-02",
    slug: "lakeside-coliving-new-town",
    orgId: "org_sunrise_01",
    name: "Lakeside Co-Living",
    propertyTypeCode: "COLIVING",
    accommodationType: "CO_LIVING",
    locality: "New Town Action Area I",
    city: "Kolkata",
    addressLine: "18B Ecospace Avenue, Action Area I, New Town, Kolkata 700156",
    contactPhone: "9830202020",
    contactEmail: "desk.lakeside@sunriseliving.example",
    shortDescription:
      "Contemporary co-living suites with shared study lounges, fiber internet, and dining hall.",
    operatingStatus: "ACTIVE",
    published: true,
    updatedAtIso: "2026-12-01T09:00:00.000Z",
    updatedBy: "Vikram Chatterjee (Owner · Demo)",
    isDemoMock: true,
  },
];

export const MOCK_GENERAL_PREFERENCES: OwnerGeneralPreferencesDto = {
  orgId: "org_sunrise_01",
  defaultReportPeriod: "THIS_MONTH",
  dateFormat: "DD MMM YYYY",
  currencyDisplay: "INR_SYMBOL",
  defaultTablePageSize: 5,
  compactTables: false,
  showDemoBadges: true,
  updatedAtIso: "2026-12-01T09:00:00.000Z",
  updatedBy: "Vikram Chatterjee (Owner · Demo)",
  isDemoMock: true,
};

export const MOCK_OPERATIONAL_SETTINGS: OwnerOperationalSettingsDto[] = [
  {
    propertyId: "prop_saltlake_01",
    mealsServiceEnabled: true,
    mealPolicyNote:
      "Daily breakfast, lunch, evening snacks, and dinner service in Sunrise Dining Hall. Optional resident meal plans or included plan tracks apply per stay agreement.",
    defaultBillingDay: 5,
    defaultNoticePeriodDays: 30,
    requireNoticeBeforeCheckout: true,
    allowPublicVisitRequests: true,
    serviceRequestSlaDays: 2,
    updatedAtIso: "2026-12-01T09:00:00.000Z",
    updatedBy: "Vikram Chatterjee (Owner · Demo)",
    isDemoMock: true,
  },
  {
    propertyId: "prop_newtown_02",
    mealsServiceEnabled: true,
    mealPolicyNote:
      "Flexible in-house co-living dining subscription across breakfast and dinner with shared pantry access.",
    defaultBillingDay: 5,
    defaultNoticePeriodDays: 30,
    requireNoticeBeforeCheckout: true,
    allowPublicVisitRequests: true,
    serviceRequestSlaDays: 2,
    updatedAtIso: "2026-12-01T09:00:00.000Z",
    updatedBy: "Vikram Chatterjee (Owner · Demo)",
    isDemoMock: true,
  },
];

export const MOCK_NOTIFICATION_PREFERENCES: OwnerNotificationPreferencesDto = {
  orgId: "org_sunrise_01",
  bookingAlerts: true,
  paymentAlerts: true,
  serviceRequestAlerts: true,
  lowStockAlerts: true,
  mealAlerts: false,
  deliveryModeLabel:
    "Demo session preference only — email, SMS, and WhatsApp gateways are not connected in Phase 03.",
  updatedAtIso: "2026-12-01T09:00:00.000Z",
  updatedBy: "Vikram Chatterjee (Owner · Demo)",
  isDemoMock: true,
};

export const MOCK_SETTINGS_AUDIT_LOG: OwnerSettingsAuditEntryDto[] = [
  {
    id: "set_aud_1001",
    scope: "PROPERTY",
    propertyId: "prop_saltlake_01",
    propertyCode: "SN-SLK-01",
    categoryLabel: "Operational Settings",
    settingChanged: "Notice period default",
    previousValue: "Not set",
    newValue: "30 days",
    reason: "Initialized baseline residence notice rule for Phase 03 demo.",
    timestampIso: "2026-12-01T09:00:00.000Z",
    actorLabel: "Vikram Chatterjee (Owner · Demo)",
    isDemoMock: true,
  },
];
