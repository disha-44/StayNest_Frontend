export {
  dynamicMasterValueSchema,
  generalPreferencesSchema,
  MASTER_GROUP_METADATA,
  notificationPreferencesSchema,
  operationalSettingsSchema,
  propertySettingsSchema,
  type DynamicMasterValueFormValues,
  type GeneralPreferencesFormValues,
  type NotificationPreferencesFormValues,
  type OperationalSettingsFormValues,
  type PropertySettingsFormValues,
} from "@/lib/validations/settings";
export { authService, settingsService } from "@/mock/services/portal-services";
export type {
  DeleteDynamicMasterOptionInput,
  DynamicMasterCategorySummaryDto,
  DynamicMasterOptionDto,
  MasterGroupType,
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
  SettingsCategoryKey,
  SettingsCurrencyFormatPreference,
  SettingsDateFormatPreference,
  SettingsScopeType,
  UserSessionDto,
} from "@/types/entities";

export const SETTINGS_MODULE = {
  key: "settings",
  label: "Settings & Configuration",
  permissions: ["property.manage"] as const,
} as const;
