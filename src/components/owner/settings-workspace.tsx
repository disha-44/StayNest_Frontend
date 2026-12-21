"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Bell,
  Building2,
  Clock,
  Edit3,
  ExternalLink,
  Info,
  Loader2,
  Lock,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserCheck,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { useOwnerContext } from "@/app/(owner)/admin/owner-context";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { useToast } from "@/components/feedback/toast";
import { FormField } from "@/components/forms/form-field";
import { SettingsMasterDialog } from "@/components/owner/settings-master-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatDateLabel } from "@/lib/utils/format";
import {
  authService,
  generalPreferencesSchema,
  MASTER_GROUP_METADATA,
  notificationPreferencesSchema,
  operationalSettingsSchema,
  propertySettingsSchema,
  settingsService,
  type GeneralPreferencesFormValues,
  type MasterGroupType,
  type NotificationPreferencesFormValues,
  type OperationalSettingsFormValues,
  type OwnerDynamicMasterRecordDto,
  type OwnerGeneralPreferencesDto,
  type OwnerNotificationPreferencesDto,
  type OwnerOperationalSettingsDto,
  type OwnerPropertySettingsDto,
  type OwnerSettingsAuditEntryDto,
  type OwnerSettingsWorkspaceDto,
  type PropertySettingsFormValues,
  type SettingsCategoryKey,
  type UserSessionDto,
} from "@/modules/settings";

export function SettingsWorkspace() {
  const { selectedPropertyId } = useOwnerContext();
  return <SettingsWorkspaceContent key={selectedPropertyId} />;
}

function SettingsWorkspaceContent() {
  const { selectedPropertyId, properties } = useOwnerContext();
  const { notify } = useToast();

  const [activeTab, setActiveTab] =
    React.useState<SettingsCategoryKey>("PROPERTY");
  const [tabRestrictedError, setTabRestrictedError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<OwnerSettingsWorkspaceDto | null>(
    null,
  );
  const [session, setSession] = React.useState<UserSessionDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [reloadToken, setReloadToken] = React.useState(0);

  const activeProperty =
    properties.find((p) => p.id === selectedPropertyId) ?? properties[0];

  React.useEffect(() => {
    let cancelled = false;
    async function loadSettings() {
      if (!selectedPropertyId) return;
      setIsLoading(true);
      setLoadError(null);
      setTabRestrictedError(null);
      try {
        const [wsRes, sesRes] = await Promise.all([
          settingsService.getOwnerSettingsWorkspace(selectedPropertyId),
          authService.getDemoSession("owner"),
        ]);
        if (cancelled) return;
        if (!wsRes.success) {
          setLoadError(wsRes.error.message);
          return;
        }
        if (wsRes.data) {
          setData(wsRes.data);
          const allowProp = Boolean(
            wsRes.data.canManagePropertySettings ?? wsRes.data.propertySettings,
          );
          const allowOrg = Boolean(
            wsRes.data.canManageOrgSettings ?? wsRes.data.generalPreferences,
          );
          const urlTab =
            typeof window !== "undefined"
              ? new URLSearchParams(window.location.search)
                  .get("tab")
                  ?.trim()
                  .toUpperCase()
              : undefined;

          if (
            (urlTab === "PROPERTY" || urlTab === "OPERATIONAL") &&
            !allowProp
          ) {
            setTabRestrictedError(
              wsRes.data.propertySettingsRestrictedReason ??
                'Access denied (403): Property settings require "property.manage" permission.',
            );
          } else if (
            (urlTab === "GENERAL" ||
              urlTab === "MASTERS" ||
              urlTab === "NOTIFICATIONS") &&
            !allowOrg
          ) {
            setTabRestrictedError(
              wsRes.data.orgSettingsRestrictedReason ??
                'Access denied (403): Organization settings require "org.manage" permission and Owner/Org Admin role.',
            );
          } else if (
            urlTab === "PROPERTY" ||
            urlTab === "GENERAL" ||
            urlTab === "OPERATIONAL" ||
            urlTab === "MASTERS" ||
            urlTab === "NOTIFICATIONS" ||
            urlTab === "ACCOUNT"
          ) {
            setActiveTab(urlTab);
          } else if (!allowProp && allowOrg) {
            setActiveTab("GENERAL");
          } else if (!allowProp && !allowOrg) {
            setActiveTab("ACCOUNT");
          }
        }
        if (sesRes.success && sesRes.data) setSession(sesRes.data);
      } catch {
        if (!cancelled) {
          setLoadError("Unable to load Settings & Configuration right now.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadSettings();
    return () => {
      cancelled = true;
    };
  }, [selectedPropertyId, reloadToken]);

  const handleSavedSuccess = (title: string, description: string) => {
    setReloadToken((n) => n + 1);
    notify({ variant: "success", title, description });
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E4E3EA] bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-[#191B32]">
              Settings &amp; Configuration
            </h1>
            {activeProperty ? (
              <Badge variant="lilac">
                <Building2 className="mr-1 h-3 w-3" />
                {data?.propertySettings?.name ?? activeProperty.name} (
                {activeProperty.code})
              </Badge>
            ) : null}
            <Badge variant="neutral">Session-Scoped Demo Config</Badge>
          </div>
          <p className="text-sm text-[#5B6074]">
            Centralized property profile, operational defaults, Dynamic Masters, display preferences, and demo notification toggles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="info">Property-Specific: Profile &amp; Ops</Badge>
          <Badge variant="lilac">Global Org: Dynamic Masters</Badge>
          <Badge variant="neutral">Preferences: UI &amp; Demo Alerts</Badge>
        </div>
      </div>

      {loadError ? (
        <ErrorState
          title="Could not load settings"
          message={loadError}
          onRetry={() => setReloadToken((n) => n + 1)}
        />
      ) : tabRestrictedError ? (
        <ErrorState
          title="Access Denied (403)"
          message={tabRestrictedError}
        />
      ) : isLoading && !data ? (
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : data ? (
        <>
          {(() => {
            const allowProp = Boolean(
              (data.canManagePropertySettings ?? true) &&
                data.propertySettings &&
                data.operationalSettings,
            );
            const allowOrg = Boolean(
              (data.canManageOrgSettings ?? true) &&
                data.generalPreferences &&
                data.notificationPreferences,
            );
            return (
              <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as SettingsCategoryKey)}
                className="space-y-5"
              >
                <TabsList className="flex flex-wrap">
                  {allowProp ? (
                    <TabsTrigger value="PROPERTY">Property Settings</TabsTrigger>
                  ) : null}
                  {allowOrg ? (
                    <TabsTrigger value="GENERAL">General Preferences</TabsTrigger>
                  ) : null}
                  {allowProp ? (
                    <TabsTrigger value="OPERATIONAL">
                      Operational Settings
                    </TabsTrigger>
                  ) : null}
                  {allowOrg ? (
                    <TabsTrigger value="MASTERS">Dynamic Masters</TabsTrigger>
                  ) : null}
                  {allowOrg ? (
                    <TabsTrigger value="NOTIFICATIONS">
                      Notification Preferences
                    </TabsTrigger>
                  ) : null}
                  <TabsTrigger value="ACCOUNT">
                    Account &amp; Security
                  </TabsTrigger>
                </TabsList>

                {allowProp && data.propertySettings ? (
                  <TabsContent value="PROPERTY">
                    <PropertySettingsSection
                      key={`${data.propertySettings.propertyId}_${data.propertySettings.updatedAtIso}`}
                      settings={data.propertySettings}
                      onSaved={(updated) =>
                        handleSavedSuccess(
                          "Property Settings Saved",
                          `Updated configuration for ${updated.name} (${updated.propertyCode}).`,
                        )
                      }
                    />
                  </TabsContent>
                ) : null}

                {allowOrg && data.generalPreferences ? (
                  <TabsContent value="GENERAL">
                    <GeneralPreferencesSection
                      key={data.generalPreferences.updatedAtIso}
                      prefs={data.generalPreferences}
                      onSaved={() =>
                        handleSavedSuccess(
                          "General Preferences Saved",
                          "Updated org display and default reporting preferences (stored ledger amounts unchanged).",
                        )
                      }
                    />
                  </TabsContent>
                ) : null}

                {allowProp && data.propertySettings && data.operationalSettings ? (
                  <TabsContent value="OPERATIONAL">
                    <OperationalSettingsSection
                      key={`${data.operationalSettings.propertyId}_${data.operationalSettings.updatedAtIso}`}
                      propertyName={data.propertySettings.name}
                      propertyCode={data.propertySettings.propertyCode}
                      settings={data.operationalSettings}
                      onSaved={(updated) =>
                        handleSavedSuccess(
                          "Operational Settings Saved",
                          `Synced defaults & meal service (${updated.mealsServiceEnabled ? "Active" : "Disabled"}) for ${data.propertySettings?.name ?? activeProperty?.name ?? "property"}.`,
                        )
                      }
                    />
                  </TabsContent>
                ) : null}

                {allowOrg ? (
                  <TabsContent value="MASTERS">
                    <DynamicMastersSection
                      masters={data.masters}
                      onChanged={(title, desc) => handleSavedSuccess(title, desc)}
                    />
                  </TabsContent>
                ) : null}

                {allowOrg && data.notificationPreferences ? (
                  <TabsContent value="NOTIFICATIONS">
                    <NotificationPreferencesSection
                      key={data.notificationPreferences.updatedAtIso}
                      prefs={data.notificationPreferences}
                      onSaved={() =>
                        handleSavedSuccess(
                          "Demo Notification Preferences Saved",
                          "Saved preference toggles for this browser session (no external messages sent).",
                        )
                      }
                    />
                  </TabsContent>
                ) : null}

                <TabsContent value="ACCOUNT">
                  <AccountSecuritySection
                    session={session}
                    properties={properties}
                  />
                </TabsContent>
              </Tabs>
            );
          })()}

          {/* Settings Change History / Audit Trail */}
          <SettingsAuditSection auditHistory={data.auditHistory} />
        </>
      ) : null}
    </div>
  );
}

// ============================================================================
// 1. PROPERTY SETTINGS (PROPERTY-SCOPED)
// ============================================================================
function PropertySettingsSection({
  settings,
  onSaved,
}: {
  settings: OwnerPropertySettingsDto;
  onSaved: (updated: OwnerPropertySettingsDto) => void;
}) {
  const [attemptKey] = React.useState(
    () => `set_prop_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
  );
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [confirmDeactivateOpen, setConfirmDeactivateOpen] =
    React.useState(false);
  const [pendingValues, setPendingValues] =
    React.useState<PropertySettingsFormValues | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<PropertySettingsFormValues>({
    resolver: zodResolver(propertySettingsSchema),
    mode: "onBlur",
    defaultValues: {
      name: settings.name,
      propertyTypeCode:
        settings.propertyTypeCode as PropertySettingsFormValues["propertyTypeCode"],
      accommodationType: settings.accommodationType,
      locality: settings.locality,
      city: settings.city,
      addressLine: settings.addressLine,
      contactPhone: settings.contactPhone,
      contactEmail: settings.contactEmail,
      shortDescription: settings.shortDescription,
      operatingStatus: settings.operatingStatus,
      published: settings.published,
      reason: "",
      simulateFailure: false,
    },
  });

  const executeSave = async (values: PropertySettingsFormValues) => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);
    try {
      const res = await settingsService.savePropertySettings({
        propertyId: settings.propertyId,
        name: values.name.trim(),
        propertyTypeCode: values.propertyTypeCode,
        accommodationType: values.accommodationType,
        locality: values.locality.trim(),
        city: values.city.trim(),
        addressLine: values.addressLine.trim(),
        contactPhone: values.contactPhone.trim(),
        contactEmail: values.contactEmail.trim(),
        shortDescription: values.shortDescription.trim(),
        operatingStatus: values.operatingStatus,
        published: values.published,
        reason: values.reason?.trim() || undefined,
        simulateFailure: Boolean(values.simulateFailure),
        idempotencyKey: attemptKey,
      });

      if (!res.success) {
        if (res.error.fieldErrors) {
          for (const [f, msgs] of Object.entries(res.error.fieldErrors)) {
            if (msgs?.[0]) {
              setError(f as keyof PropertySettingsFormValues, {
                type: "server",
                message: msgs[0],
              });
            }
          }
        }
        setSubmitError(res.error.message);
        return;
      }

      if (res.data) {
        setConfirmDeactivateOpen(false);
        setPendingValues(null);
        onSaved(res.data);
      }
    } catch {
      setSubmitError("Unable to save Property Settings right now.");
    } finally {
      setIsSaving(false);
    }
  };

  const onValidSubmit = (values: PropertySettingsFormValues) => {
    if (
      settings.operatingStatus === "ACTIVE" &&
      values.operatingStatus === "INACTIVE"
    ) {
      setPendingValues(values);
      setConfirmDeactivateOpen(true);
      return;
    }
    void executeSave(values);
  };

  return (
    <Card className="border-[#E4E3EA]">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Building2 className="h-5 w-5 text-[#4138C2]" />
              Property Profile &amp; Listing Metadata
            </CardTitle>
            <p className="mt-1 text-xs text-[#5B6074]">
              Property-specific configuration for{" "}
              <strong>{settings.propertyCode}</strong>. Changes apply only to this property in the active browser session.
            </p>
          </div>
          <Badge variant="info">Scope: Property ({settings.propertyCode})</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Immutable identifiers */}
        <div className="grid gap-3 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3.5 text-xs sm:grid-cols-4">
          <div>
            <span className="text-[#5B6074]">Property ID</span>
            <p className="font-mono font-semibold text-[#191B32]">
              {settings.propertyId}
            </p>
          </div>
          <div>
            <span className="text-[#5B6074]">Property Code</span>
            <p className="font-mono font-semibold text-[#191B32]">
              {settings.propertyCode}
            </p>
          </div>
          <div>
            <span className="text-[#5B6074]">URL Slug</span>
            <p className="font-mono font-semibold text-[#191B32]">
              {settings.slug}
            </p>
          </div>
          <div>
            <span className="text-[#5B6074]">Last Updated</span>
            <p className="font-semibold text-[#191B32]">
              {formatDateLabel(settings.updatedAtIso.slice(0, 10))}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit(onValidSubmit)}
          className="space-y-4"
          noValidate
        >
          {submitError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p>{submitError}</p>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="set-prop-name"
              label="Property display name"
              required
              error={errors.name?.message}
            >
              <Input id="set-prop-name" {...register("name")} />
            </FormField>

            <FormField
              id="set-prop-acc"
              label="Accommodation type"
              required
              error={errors.accommodationType?.message}
            >
              <Controller
                name="accommodationType"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="set-prop-acc">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LADIES">Ladies PG</SelectItem>
                      <SelectItem value="GENTS">Gents PG</SelectItem>
                      <SelectItem value="CO_LIVING">Co-living</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              id="set-prop-type"
              label="Property format"
              required
              error={errors.propertyTypeCode?.message}
            >
              <Controller
                name="propertyTypeCode"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="set-prop-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PG_COLIVING">PG &amp; Co-Living</SelectItem>
                      <SelectItem value="COLIVING">Co-Living</SelectItem>
                      <SelectItem value="PG">PG Residence</SelectItem>
                      <SelectItem value="HOSTEL">Hostel</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              id="set-prop-locality"
              label="Locality / Area"
              required
              error={errors.locality?.message}
            >
              <Input id="set-prop-locality" {...register("locality")} />
            </FormField>

            <FormField
              id="set-prop-city"
              label="City"
              required
              error={errors.city?.message}
            >
              <Input id="set-prop-city" {...register("city")} />
            </FormField>
          </div>

          <FormField
            id="set-prop-address"
            label="Property street address"
            required
            error={errors.addressLine?.message}
          >
            <Input id="set-prop-address" {...register("addressLine")} />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="set-prop-phone"
              label="Property desk phone"
              required
              error={errors.contactPhone?.message}
            >
              <Input id="set-prop-phone" {...register("contactPhone")} />
            </FormField>

            <FormField
              id="set-prop-email"
              label="Property desk email (demo)"
              required
              error={errors.contactEmail?.message}
            >
              <Input id="set-prop-email" type="email" {...register("contactEmail")} />
            </FormField>
          </div>

          <FormField
            id="set-prop-desc"
            label="Property description"
            required
            error={errors.shortDescription?.message}
          >
            <Textarea
              id="set-prop-desc"
              rows={2}
              {...register("shortDescription")}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="set-prop-status"
              label="Operating status"
              required
              error={errors.operatingStatus?.message}
            >
              <Controller
                name="operatingStatus"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="set-prop-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Active Operations</SelectItem>
                      <SelectItem value="INACTIVE">
                        Inactive / Maintenance Pause
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <div className="flex items-start gap-2.5 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3">
              <Controller
                name="published"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="set-prop-published"
                    checked={Boolean(field.value)}
                    onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                    className="mt-0.5"
                  />
                )}
              />
              <label
                htmlFor="set-prop-published"
                className="cursor-pointer text-xs leading-relaxed text-[#5B6074]"
              >
                <span className="font-medium text-[#191B32]">
                  Public catalog visibility (demo)
                </span>{" "}
                — controls demo workspace flag only; external real-estate portals are not linked.
              </label>
            </div>
          </div>

          <FormField
            id="set-prop-reason"
            label="Audit reason / note (optional)"
            error={errors.reason?.message}
          >
            <Input
              id="set-prop-reason"
              placeholder="Optional note stored in session change history..."
              {...register("reason")}
            />
          </FormField>

          <div className="flex items-start gap-2.5 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3">
            <Controller
              name="simulateFailure"
              control={control}
              render={({ field }) => (
                <Checkbox
                  id="set-prop-sim-fail"
                  checked={Boolean(field.value)}
                  onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                  className="mt-0.5"
                />
              )}
            />
            <label
              htmlFor="set-prop-sim-fail"
              className="cursor-pointer text-xs leading-relaxed text-[#5B6074]"
            >
              <span className="font-medium text-[#191B32]">
                Simulate save error (QA check)
              </span>{" "}
              — forces a mock 500 error while retaining edited values for retry.
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E3EA] pt-4">
            <div className="flex flex-wrap gap-2 text-xs">
              <Button variant="outline" size="sm" asChild>
                <Link href="/admin/rooms">
                  Manage Physical Rooms
                  <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href="/admin/website">
                  Website Gallery Management
                  <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>

            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving Property Settings...
                </>
              ) : (
                "Save Property Settings"
              )}
            </Button>
          </div>
        </form>

        <Dialog
          open={confirmDeactivateOpen}
          onOpenChange={setConfirmDeactivateOpen}
        >
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Confirm Property Status Change</DialogTitle>
              <DialogDescription>
                Setting <strong>{settings.name}</strong> to Inactive updates property operating metadata without cancelling existing bookings, stays, or finance records.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmDeactivateOpen(false)}
                disabled={isSaving}
              >
                Back
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={isSaving}
                onClick={() => {
                  if (pendingValues) void executeSave(pendingValues);
                }}
              >
                Confirm Mark Inactive
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// 2. GENERAL PREFERENCES (GLOBAL DISPLAY PREFERENCES)
// ============================================================================
function GeneralPreferencesSection({
  prefs,
  onSaved,
}: {
  prefs: OwnerGeneralPreferencesDto;
  onSaved: () => void;
}) {
  const [attemptKey] = React.useState(
    () => `set_gen_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
  );
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const { control, handleSubmit } = useForm<GeneralPreferencesFormValues>({
    resolver: zodResolver(generalPreferencesSchema),
    defaultValues: {
      defaultReportPeriod: prefs.defaultReportPeriod,
      dateFormat: prefs.dateFormat,
      currencyDisplay: prefs.currencyDisplay,
      defaultTablePageSize: prefs.defaultTablePageSize,
      compactTables: prefs.compactTables,
      showDemoBadges: prefs.showDemoBadges,
      simulateFailure: false,
    },
  });

  const onValidSubmit = async (values: GeneralPreferencesFormValues) => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);
    try {
      const res = await settingsService.saveGeneralPreferences({
        ...values,
        simulateFailure: Boolean(values.simulateFailure),
        idempotencyKey: attemptKey,
      });
      if (!res.success) {
        setSubmitError(res.error.message);
        return;
      }
      onSaved();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="border-[#E4E3EA]">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Settings className="h-5 w-5 text-[#4138C2]" />
              General Workspace Preferences
            </CardTitle>
            <p className="mt-1 text-xs text-[#5B6074]">
              Global UI formatting &amp; table density preferences. Changing display formats never modifies stored INR amounts or ISO dates.
            </p>
          </div>
          <Badge variant="neutral">Scope: Global Preferences</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onValidSubmit)} className="space-y-4">
          {submitError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p>{submitError}</p>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="set-gen-period"
              label="Default reporting window"
              required
            >
              <Controller
                name="defaultReportPeriod"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="set-gen-period">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TODAY">Today</SelectItem>
                      <SelectItem value="LAST_7_DAYS">Last 7 days</SelectItem>
                      <SelectItem value="LAST_30_DAYS">Last 30 days</SelectItem>
                      <SelectItem value="THIS_MONTH">This month</SelectItem>
                      <SelectItem value="PREVIOUS_MONTH">
                        Previous month
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField id="set-gen-date" label="Preferred date display format" required>
              <Controller
                name="dateFormat"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="set-gen-date">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DD MMM YYYY">
                        14 Dec 2026 (DD MMM YYYY)
                      </SelectItem>
                      <SelectItem value="YYYY-MM-DD">
                        2026-12-14 (ISO YYYY-MM-DD)
                      </SelectItem>
                      <SelectItem value="DD/MM/YYYY">
                        14/12/2026 (DD/MM/YYYY)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField id="set-gen-curr" label="Currency display style" required>
              <Controller
                name="currencyDisplay"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="set-gen-curr">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="INR_SYMBOL">
                        Symbol format (₹6,800.00)
                      </SelectItem>
                      <SelectItem value="INR_CODE">
                        ISO code format (INR 6,800.00)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField id="set-gen-pagesize" label="Default table page size" required>
              <Controller
                name="defaultTablePageSize"
                control={control}
                render={({ field }) => (
                  <Select
                    value={String(field.value)}
                    onValueChange={(v) => field.onChange(Number(v) as 4 | 5 | 10)}
                  >
                    <SelectTrigger id="set-gen-pagesize">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="4">4 rows per page</SelectItem>
                      <SelectItem value="5">5 rows per page</SelectItem>
                      <SelectItem value="10">10 rows per page</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-2.5 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3">
              <Controller
                name="compactTables"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="set-gen-compact"
                    checked={Boolean(field.value)}
                    onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                    className="mt-0.5"
                  />
                )}
              />
              <label
                htmlFor="set-gen-compact"
                className="cursor-pointer text-xs text-[#5B6074]"
              >
                <span className="font-medium text-[#191B32]">
                  Compact table spacing
                </span>{" "}
                — denser row padding preference inside desktop lists.
              </label>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3">
              <Controller
                name="showDemoBadges"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="set-gen-demo"
                    checked={Boolean(field.value)}
                    onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                    className="mt-0.5"
                  />
                )}
              />
              <label
                htmlFor="set-gen-demo"
                className="cursor-pointer text-xs text-[#5B6074]"
              >
                <span className="font-medium text-[#191B32]">
                  Show demo disclosure badges
                </span>{" "}
                — visibly mark synthetic workspace widgets.
              </label>
            </div>
          </div>

          <div className="flex justify-end border-t border-[#E4E3EA] pt-4">
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving Preferences...
                </>
              ) : (
                "Save General Preferences"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// 3. OPERATIONAL SETTINGS (SYNCS DIRECTLY WITH MEALS & PROPERTY OPS)
// ============================================================================
function OperationalSettingsSection({
  propertyName,
  propertyCode,
  settings,
  onSaved,
}: {
  propertyName: string;
  propertyCode: string;
  settings: OwnerOperationalSettingsDto;
  onSaved: (updated: OwnerOperationalSettingsDto) => void;
}) {
  const [attemptKey] = React.useState(
    () => `set_op_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
  );
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<OperationalSettingsFormValues>({
    resolver: zodResolver(operationalSettingsSchema),
    mode: "onBlur",
    defaultValues: {
      mealsServiceEnabled: settings.mealsServiceEnabled,
      mealPolicyNote: settings.mealPolicyNote,
      defaultBillingDay: settings.defaultBillingDay,
      defaultNoticePeriodDays: settings.defaultNoticePeriodDays,
      requireNoticeBeforeCheckout: settings.requireNoticeBeforeCheckout,
      allowPublicVisitRequests: settings.allowPublicVisitRequests,
      serviceRequestSlaDays: settings.serviceRequestSlaDays,
      reason: "",
      simulateFailure: false,
    },
  });

  const onValidSubmit = async (values: OperationalSettingsFormValues) => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);
    try {
      const res = await settingsService.saveOperationalSettings({
        propertyId: settings.propertyId,
        mealsServiceEnabled: values.mealsServiceEnabled,
        mealPolicyNote: values.mealPolicyNote.trim(),
        defaultBillingDay: Number(values.defaultBillingDay),
        defaultNoticePeriodDays: values.defaultNoticePeriodDays,
        requireNoticeBeforeCheckout: values.requireNoticeBeforeCheckout,
        allowPublicVisitRequests: values.allowPublicVisitRequests,
        serviceRequestSlaDays: Number(values.serviceRequestSlaDays),
        reason: values.reason?.trim() || undefined,
        simulateFailure: Boolean(values.simulateFailure),
        idempotencyKey: attemptKey,
      });
      if (!res.success) {
        setSubmitError(res.error.message);
        return;
      }
      if (res.data) onSaved(res.data);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="border-[#E4E3EA]">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <SlidersHorizontal className="h-5 w-5 text-[#4138C2]" />
              Property Operational Defaults
            </CardTitle>
            <p className="mt-1 text-xs text-[#5B6074]">
              Synchronizes directly with <strong>/admin/meals</strong> (`mealsServiceEnabled`), plus billing day, move-out notice, and SLA guidelines for {propertyName}.
            </p>
          </div>
          <Badge variant="info">Scope: Property ({propertyCode})</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onValidSubmit)} className="space-y-4">
          {submitError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p>{submitError}</p>
            </div>
          ) : null}

          <div className="space-y-3 rounded-2xl border border-[#E4E3EA] bg-[#F7F6F2] p-4">
            <div className="flex items-start gap-2.5">
              <Controller
                name="mealsServiceEnabled"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="set-op-meals"
                    checked={Boolean(field.value)}
                    onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                    className="mt-0.5"
                  />
                )}
              />
              <label
                htmlFor="set-op-meals"
                className="cursor-pointer text-xs leading-relaxed text-[#5B6074]"
              >
                <span className="font-semibold text-[#191B32]">
                  Enable In-House Meal Catering Service
                </span>{" "}
                — shares the single canonical flag with <code>/admin/meals</code>,{" "}
                <code>/admin/reports</code>, and public <code>/menu</code>. Disabling suppresses dining schedules without deleting stored records.
              </label>
            </div>

            <FormField
              id="set-op-meal-note"
              label="Public & Dining Policy Summary"
              required
              error={errors.mealPolicyNote?.message}
            >
              <Textarea
                id="set-op-meal-note"
                rows={2}
                {...register("mealPolicyNote")}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              id="set-op-billing-day"
              label="Monthly Rent Reference Day (1–28)"
              required
              error={errors.defaultBillingDay?.message}
              hint="Informational due-day baseline; never auto-posts invoices."
            >
              <Input
                id="set-op-billing-day"
                type="number"
                min={1}
                max={28}
                {...register("defaultBillingDay", { valueAsNumber: true })}
              />
            </FormField>

            <FormField
              id="set-op-notice"
              label="Default Move-Out Notice (Days)"
              required
              error={errors.defaultNoticePeriodDays?.message}
            >
              <Controller
                name="defaultNoticePeriodDays"
                control={control}
                render={({ field }) => (
                  <Select
                    value={String(field.value)}
                    onValueChange={(v) =>
                      field.onChange(Number(v) as 15 | 30 | 45 | 60)
                    }
                  >
                    <SelectTrigger id="set-op-notice">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15 days</SelectItem>
                      <SelectItem value="30">30 days</SelectItem>
                      <SelectItem value="45">45 days</SelectItem>
                      <SelectItem value="60">60 days</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              id="set-op-sla"
              label="Service Request Target SLA (Days)"
              required
              error={errors.serviceRequestSlaDays?.message}
            >
              <Input
                id="set-op-sla"
                type="number"
                min={1}
                max={14}
                {...register("serviceRequestSlaDays", { valueAsNumber: true })}
              />
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-2.5 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3">
              <Controller
                name="requireNoticeBeforeCheckout"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="set-op-req-notice"
                    checked={Boolean(field.value)}
                    onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                    className="mt-0.5"
                  />
                )}
              />
              <label
                htmlFor="set-op-req-notice"
                className="cursor-pointer text-xs text-[#5B6074]"
              >
                <span className="font-medium text-[#191B32]">
                  Track move-out notice prior to exit
                </span>{" "}
                — advisory guideline linked to Resident Notice workflows.
              </label>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3">
              <Controller
                name="allowPublicVisitRequests"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="set-op-visits"
                    checked={Boolean(field.value)}
                    onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                    className="mt-0.5"
                  />
                )}
              />
              <label
                htmlFor="set-op-visits"
                className="cursor-pointer text-xs text-[#5B6074]"
              >
                <span className="font-medium text-[#191B32]">
                  Accept scheduled tour / visit inquiries
                </span>{" "}
                — advisory property preference for booking triage.
              </label>
            </div>
          </div>

          <FormField
            id="set-op-reason"
            label="Change reason (optional)"
            error={errors.reason?.message}
          >
            <Input
              id="set-op-reason"
              placeholder="Document why operational defaults changed..."
              {...register("reason")}
            />
          </FormField>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E3EA] pt-4">
            <div className="flex flex-wrap gap-2 text-xs">
              <Button variant="outline" size="sm" asChild>
                <Link href="/admin/meals">
                  Open Meals Module
                  <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href="/admin/services">
                  Open Service Requests
                  <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>

            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving Operational Settings...
                </>
              ) : (
                "Save Operational Settings"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// 4. DYNAMIC MASTERS MANAGEMENT (GLOBAL ORG TAXONOMIES)
// ============================================================================
function DynamicMastersSection({
  masters,
  onChanged,
}: {
  masters: OwnerDynamicMasterRecordDto[];
  onChanged: (title: string, desc: string) => void;
}) {
  const { notify } = useToast();
  const [groupFilter, setGroupFilter] = React.useState<string>("SERVICE_CATEGORY");
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [search, setSearch] = React.useState("");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingMaster, setEditingMaster] =
    React.useState<OwnerDynamicMasterRecordDto | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const filtered = masters.filter((m) => {
    if (groupFilter !== "ALL" && m.group !== groupFilter) return false;
    if (statusFilter === "ACTIVE" && !m.isActive) return false;
    if (statusFilter === "INACTIVE" && m.isActive) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        m.code.toLowerCase().includes(q) ||
        m.label.toLowerCase().includes(q) ||
        m.group.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleToggleActive = async (item: OwnerDynamicMasterRecordDto) => {
    if (busyId) return;
    setBusyId(item.id);
    try {
      const res = await settingsService.saveDynamicMasterOption({
        masterId: item.id,
        group: item.group,
        code: item.code,
        label: item.label,
        sortOrder: item.sortOrder,
        isActive: !item.isActive,
        reason: !item.isActive
          ? "Reactivated master value"
          : "Deactivated safely while preserving historical references",
      });
      if (!res.success) {
        notify({
          variant: "error",
          title: "Update failed",
          description: res.error.message,
        });
        return;
      }
      onChanged(
        !item.isActive ? `Activated ${item.code}` : `Deactivated ${item.code}`,
        `${item.label} updated safely without altering existing module records.`,
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCustom = async (item: OwnerDynamicMasterRecordDto) => {
    if (busyId) return;
    setBusyId(item.id);
    try {
      const res = await settingsService.deleteDynamicMasterOption({
        masterId: item.id,
      });
      if (!res.success) {
        notify({
          variant: "error",
          title: "Cannot delete master value",
          description: res.error.message,
        });
        return;
      }
      onChanged(
        `Removed ${item.code}`,
        `Unreferenced custom value "${item.label}" was deleted.`,
      );
    } finally {
      setBusyId(null);
    }
  };

  const columns: DataTableColumn<OwnerDynamicMasterRecordDto>[] = [
    {
      key: "code",
      header: "Code & Category",
      renderCell: (row) => (
        <div className="text-xs">
          <span className="font-mono font-semibold text-[#4138C2]">
            {row.code}
          </span>
          <p className="text-[#5B6074]">{row.group}</p>
        </div>
      ),
    },
    {
      key: "label",
      header: "Display Label",
      renderCell: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-[#191B32]">{row.label}</p>
          <p className="text-[#5B6074]">Sort #{row.sortOrder}</p>
        </div>
      ),
    },
    {
      key: "refs",
      header: "References",
      renderCell: (row) => (
        <Badge variant={row.referenceCount > 0 ? "warning" : "neutral"}>
          {row.referenceSummary}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (row) => (
        <StatusBadge status={row.isActive ? "ACTIVE" : "INACTIVE"} />
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      renderCell: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busyId === row.id}
            onClick={() => {
              setEditingMaster(row);
              setDialogOpen(true);
            }}
          >
            <Edit3 className="mr-1 h-3 w-3" />
            Edit
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busyId === row.id}
            onClick={() => handleToggleActive(row)}
          >
            {row.isActive ? "Deactivate" : "Activate"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busyId === row.id || row.isSeedDefault || row.referenceCount > 0}
            title={
              row.referenceCount > 0
                ? "Referenced records cannot be deleted; deactivate instead"
                : row.isSeedDefault
                  ? "Seed default options cannot be deleted; deactivate instead"
                  : "Delete unreferenced custom value"
            }
            onClick={() => handleDeleteCustom(row)}
            aria-label={`Delete ${row.code}`}
          >
            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <Card className="border-[#E4E3EA]">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <SlidersHorizontal className="h-5 w-5 text-[#4138C2]" />
                Organization Dynamic Masters
              </CardTitle>
              <p className="mt-1 text-xs text-[#5B6074]">
                Shared dropdown taxonomies across Rooms, Staff, Services, Inventory, Finance, and Meals. Seeded or referenced values cannot be physically deleted; deactivate them safely so historical records remain readable.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => {
                setEditingMaster(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add Master Value
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6074]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search code or label..."
                aria-label="Search dynamic masters"
                className="pl-9"
              />
            </div>

            <Select value={groupFilter} onValueChange={setGroupFilter}>
              <SelectTrigger aria-label="Filter master category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Master Categories</SelectItem>
                {MASTER_GROUP_METADATA.map((g) => (
                  <SelectItem key={g.group} value={g.group}>
                    {g.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(v) =>
                setStatusFilter(v as "ALL" | "ACTIVE" | "INACTIVE")
              }
            >
              <SelectTrigger aria-label="Filter master status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="ACTIVE">Active only</SelectItem>
                <SelectItem value="INACTIVE">Inactive only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="hidden lg:block">
            <DataTable
              columns={columns}
              data={filtered}
              getRowKey={(r) => r.id}
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:hidden">
            {filtered.map((row) => (
              <Card key={row.id} className="border-[#E4E3EA]">
                <CardContent className="space-y-2.5 pt-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#4138C2]">
                      {row.code}
                    </span>
                    <StatusBadge status={row.isActive ? "ACTIVE" : "INACTIVE"} />
                  </div>
                  <p className="font-semibold text-[#191B32]">{row.label}</p>
                  <p className="text-[#5B6074]">{row.referenceSummary}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingMaster(row);
                        setDialogOpen(true);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => handleToggleActive(row)}
                    >
                      {row.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      <SettingsMasterDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        defaultGroup={
          groupFilter !== "ALL"
            ? (groupFilter as MasterGroupType)
            : "SERVICE_CATEGORY"
        }
        editingMaster={editingMaster}
        onSaved={(saved, mode) =>
          onChanged(
            mode === "edit" ? `Updated ${saved.code}` : `Added ${saved.code}`,
            `Master "${saved.label}" saved in ${saved.group}.`,
          )
        }
      />
    </div>
  );
}

// ============================================================================
// 5. NOTIFICATION PREFERENCES (DEMO-ONLY)
// ============================================================================
function NotificationPreferencesSection({
  prefs,
  onSaved,
}: {
  prefs: OwnerNotificationPreferencesDto;
  onSaved: () => void;
}) {
  const [attemptKey] = React.useState(
    () => `set_notif_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
  );
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const { control, handleSubmit } =
    useForm<NotificationPreferencesFormValues>({
      resolver: zodResolver(notificationPreferencesSchema),
      defaultValues: {
        bookingAlerts: prefs.bookingAlerts,
        paymentAlerts: prefs.paymentAlerts,
        serviceRequestAlerts: prefs.serviceRequestAlerts,
        lowStockAlerts: prefs.lowStockAlerts,
        mealAlerts: prefs.mealAlerts,
        simulateFailure: false,
      },
    });

  const onValidSubmit = async (values: NotificationPreferencesFormValues) => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);
    try {
      const res = await settingsService.saveNotificationPreferences({
        ...values,
        simulateFailure: Boolean(values.simulateFailure),
        idempotencyKey: attemptKey,
      });
      if (!res.success) {
        setSubmitError(res.error.message);
        return;
      }
      onSaved();
    } finally {
      setIsSaving(false);
    }
  };

  const topics: {
    name: keyof Omit<NotificationPreferencesFormValues, "simulateFailure">;
    title: string;
    desc: string;
  }[] = [
    {
      name: "bookingAlerts",
      title: "Booking & Inquiry Updates",
      desc: "Notify preference for new public inquiries and guest booking state transitions.",
    },
    {
      name: "paymentAlerts",
      title: "Rent & Payment Reminders",
      desc: "Notify preference when rent payments or pending dues require attention.",
    },
    {
      name: "serviceRequestAlerts",
      title: "Urgent & Overdue Service Tickets",
      desc: "Notify preference for high-priority maintenance or overdue ticket targets.",
    },
    {
      name: "lowStockAlerts",
      title: "Inventory Reorder & Out-of-Stock Alerts",
      desc: "Notify preference when consumable items drop below configured reorder levels.",
    },
    {
      name: "mealAlerts",
      title: "Dining & Menu Schedule Notices",
      desc: "Notify preference for daily menu publishing and attendance updates.",
    },
  ];

  return (
    <Card className="border-[#E4E3EA]">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bell className="h-5 w-5 text-[#4138C2]" />
              Notification Preferences (Demo Configuration)
            </CardTitle>
            <p className="mt-1 text-xs text-[#5B6074]">
              {prefs.deliveryModeLabel}
            </p>
          </div>
          <Badge variant="warning">Demo Preferences Only</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            <strong>Provider Integration Pending:</strong> Toggles below persist your preference flags inside the current browser session only. StayNest Phase 03 does <strong>not</strong> send emails, SMS, WhatsApp messages, or push notifications and does not maintain a live delivery log.
          </p>
        </div>

        <form onSubmit={handleSubmit(onValidSubmit)} className="space-y-3">
          {submitError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p>{submitError}</p>
            </div>
          ) : null}

          {topics.map((topic) => (
            <label
              key={topic.name}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3.5"
            >
              <Controller
                name={topic.name}
                control={control}
                render={({ field }) => (
                  <Checkbox
                    checked={Boolean(field.value)}
                    onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                    className="mt-0.5"
                  />
                )}
              />
              <div>
                <p className="text-sm font-semibold text-[#191B32]">
                  {topic.title}
                </p>
                <p className="text-xs text-[#5B6074]">{topic.desc}</p>
              </div>
            </label>
          ))}

          <div className="flex justify-end border-t border-[#E4E3EA] pt-4">
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving Preferences...
                </>
              ) : (
                "Save Notification Preferences"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// 6. ACCOUNT & SECURITY (STRICTLY HONEST READ-ONLY DEMO SUMMARY)
// ============================================================================
function AccountSecuritySection({
  session,
  properties,
}: {
  session: UserSessionDto | null;
  properties: { id: string; name: string; code: string }[];
}) {
  const unavailableControls = [
    {
      title: "Password Reset & Credential Rotation",
      reason: "Requires backend password hashing & identity provider integration.",
    },
    {
      title: "Multi-Factor Authentication (MFA / 2FA)",
      reason: "Requires server-side TOTP/SMS verification and challenge state.",
    },
    {
      title: "Active Session Revocation & Device List",
      reason: "Requires server-issued HttpOnly refresh/session store.",
    },
    {
      title: "Role-Based Access Control (RBAC) Editing",
      reason: "Requires server-enforced authorization guards & permission tables.",
    },
    {
      title: "Account Recovery & Security Login Audit",
      reason: "Requires immutable backend authentication event logging.",
    },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="border-[#E4E3EA]">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserCheck className="h-5 w-5 text-[#4138C2]" />
              Demo Account Summary (Read-Only)
            </CardTitle>
            <Badge variant="neutral">Mock Auth Session</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          {session ? (
            <dl className="space-y-2.5 rounded-2xl border border-[#E4E3EA] bg-[#F7F6F2] p-4">
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B6074]">Display Name</dt>
                <dd className="font-semibold text-[#191B32]">
                  {session.displayName}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B6074]">Demo Email</dt>
                <dd className="font-semibold text-[#191B32]">
                  {session.email}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B6074]">Role Code</dt>
                <dd className="font-mono font-semibold text-[#4138C2]">
                  {session.role}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B6074]">Organization</dt>
                <dd className="font-mono text-[#191B32]">{session.orgId}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B6074]">Assigned Properties</dt>
                <dd className="text-right font-medium text-[#191B32]">
                  {session.assignedPropertyIds
                    .map(
                      (id) =>
                        properties.find((p) => p.id === id)?.name ?? id,
                    )
                    .join(", ")}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B6074]">Session Permissions</dt>
                <dd className="font-semibold text-[#191B32]">
                  {session.permissions.length} demo permission scopes
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-[#5B6074]">No active demo session details.</p>
          )}

          <div className="flex items-start gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-indigo-950">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4138C2]" />
            <p>
              No passwords, API keys, or session secrets are stored or exposed in browser settings. Production identity requires replacing the mock session repository with server-validated authentication.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="border-[#E4E3EA]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Lock className="h-5 w-5 text-[#5B6074]" />
            Unavailable Backend Security Controls
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {unavailableControls.map((ctrl) => (
            <div
              key={ctrl.title}
              className="rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-[#191B32]">{ctrl.title}</p>
                <Badge variant="neutral">Backend Planned</Badge>
              </div>
              <p className="mt-1 text-[#5B6074]">{ctrl.reason}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================================
// 7. AUDIT & CHANGE HISTORY (SESSION-RECORDED SETTINGS CHANGES ONLY)
// ============================================================================
function SettingsAuditSection({
  auditHistory,
}: {
  auditHistory: OwnerSettingsAuditEntryDto[];
}) {
  return (
    <Card className="border-[#E4E3EA]">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4 text-[#4138C2]" />
            Settings Change History ({auditHistory.length})
          </CardTitle>
          <span className="text-xs text-[#5B6074]">
            Records genuine save actions in this session (demo actor)
          </span>
        </div>
      </CardHeader>
      <CardContent>
        {auditHistory.length === 0 ? (
          <p className="text-xs text-[#5B6074]">
            No settings changes have been recorded in this session yet.
          </p>
        ) : (
          <ol className="space-y-2.5">
            {auditHistory.slice(0, 12).map((entry) => (
              <li
                key={entry.id}
                className="rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        entry.scope === "PROPERTY"
                          ? "info"
                          : entry.scope === "GLOBAL"
                            ? "lilac"
                            : "neutral"
                      }
                    >
                      {entry.scope}
                      {entry.propertyCode ? ` · ${entry.propertyCode}` : ""}
                    </Badge>
                    <span className="font-semibold text-[#191B32]">
                      {entry.categoryLabel}: {entry.settingChanged}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#5B6074]">
                    {formatDateLabel(entry.timestampIso.slice(0, 10))}
                  </span>
                </div>
                <p className="mt-1 text-[#5B6074]">
                  <span className="text-[#191B32]">
                    {entry.previousValue} → {entry.newValue}
                  </span>{" "}
                  • {entry.actorLabel}
                  {entry.reason ? ` • Note: "${entry.reason}"` : ""}
                </p>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
