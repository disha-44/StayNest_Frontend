"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, Loader2, Lock, Save, ShieldCheck, User } from "lucide-react";
import { useForm } from "react-hook-form";
import { useResidentPortal } from "@/app/(resident)/portal/resident-context";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { useToast } from "@/components/feedback/toast";
import { FormField } from "@/components/forms/form-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  residentPortalService,
  residentProfileFormSchema,
  type ResidentProfileDto,
  type ResidentProfileFormValues,
} from "@/modules/residents";

export function ResidentProfileView() {
  const { refreshResidentContext } = useResidentPortal();
  const [profile, setProfile] = React.useState<ResidentProfileDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);

  const loadProfile = React.useCallback(async () => {
    const res = await residentPortalService.getProfile();
    if (!res.success) {
      setErrorMessage(res.error.message);
      setRequestId(res.requestId);
      setIsLoading(false);
      return;
    }
    setErrorMessage(null);
    setProfile(res.data);
    setRequestId(res.requestId);
    setIsLoading(false);
  }, []);

  React.useEffect(() => {
    let active = true;
    async function init() {
      const res = await residentPortalService.getProfile();
      if (!active) return;
      if (!res.success) {
        setErrorMessage(res.error.message);
        setRequestId(res.requestId);
        setIsLoading(false);
        return;
      }
      setErrorMessage(null);
      setProfile(res.data);
      setRequestId(res.requestId);
      setIsLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  if (isLoading && !profile) {
    return (
      <div className="space-y-4">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (errorMessage || !profile) {
    return (
      <ErrorState
        message={errorMessage ?? "Unable to load resident profile."}
        requestId={requestId}
        onRetry={() => void loadProfile()}
      />
    );
  }

  return (
    <ResidentProfileFormCard
      key={`${profile.residentId}-${profile.phone}-${profile.email}`}
      profile={profile}
      onUpdated={async (updated) => {
        setProfile(updated);
        await refreshResidentContext();
      }}
    />
  );
}

function ResidentProfileFormCard({
  profile,
  onUpdated,
}: {
  profile: ResidentProfileDto;
  onUpdated: (updated: ResidentProfileDto) => Promise<void>;
}) {
  const { notify } = useToast();
  const [pendingValues, setPendingValues] =
    React.useState<ResidentProfileFormValues | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const form = useForm<ResidentProfileFormValues>({
    resolver: zodResolver(residentProfileFormSchema),
    defaultValues: {
      phone: profile.phone,
      email: profile.email,
      permanentAddress: profile.permanentAddress,
    },
  });

  const handleRequestSave = form.handleSubmit((values) => {
    setSubmitError(null);
    setPendingValues(values);
  });

  const handleConfirmSave = async () => {
    if (!pendingValues || isSaving) return;
    setIsSaving(true);
    setSubmitError(null);

    const res = await residentPortalService.updateSelfProfile({
      phone: pendingValues.phone,
      email: pendingValues.email,
      permanentAddress: pendingValues.permanentAddress,
    });

    setIsSaving(false);

    if (!res.success) {
      setSubmitError(res.error.message);
      setPendingValues(null);
      return;
    }

    setPendingValues(null);
    notify({
      variant: "success",
      title: "Contact profile updated",
      description: "Your mobile number, email, and address were saved for your session.",
    });
    await onUpdated(res.data);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Account &amp; Profile · {profile.residentReference}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            My Profile
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review your verified resident identity and update permitted self-service contact details.
          </p>
        </div>

        <StatusBadge status={profile.residentStatus} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] items-start">
        {/* Verified Identity Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4 text-primary" />
              Verified Resident Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-border py-2">
              <span className="text-muted-foreground">Resident name</span>
              <span className="font-bold text-foreground">{profile.fullName}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border py-2">
              <span className="text-muted-foreground">Resident reference</span>
              <span className="font-mono text-xs font-bold text-foreground">
                {profile.residentReference}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-border py-2">
              <span className="text-muted-foreground">Property</span>
              <span className="font-semibold text-foreground">
                {profile.propertyName} ({profile.propertyCode})
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-muted-foreground">Session mode</span>
              <Badge variant="lilac">{profile.demoRoleLabel}</Badge>
            </div>

            <div className="mt-2 flex items-start gap-2 rounded-[12px] border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                Legal identity, KYC verification documents, emergency contacts, and credentials are hidden or managed offline by residence staff for privacy.
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Editable Contact Form */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">Update Contact Information</CardTitle>
            <Badge variant="neutral" className="gap-1">
              <Lock className="h-3 w-3" />
              Name &amp; Stay Locked
            </Badge>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRequestSave} className="space-y-4">
              <FormField
                id="res-prof-phone"
                label="Mobile Number"
                required
                error={form.formState.errors.phone?.message}
              >
                <Input id="res-prof-phone" {...form.register("phone")} />
              </FormField>

              <FormField
                id="res-prof-email"
                label="Email Address"
                error={form.formState.errors.email?.message}
              >
                <Input id="res-prof-email" type="email" {...form.register("email")} />
              </FormField>

              <FormField
                id="res-prof-addr"
                label="Permanent Address"
                error={form.formState.errors.permanentAddress?.message}
              >
                <Textarea
                  id="res-prof-addr"
                  rows={3}
                  {...form.register("permanentAddress")}
                />
              </FormField>

              {submitError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-[12px] border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => form.reset()}
                  disabled={!form.formState.isDirty || isSaving}
                >
                  Reset
                </Button>
                <Button type="submit" disabled={!form.formState.isDirty || isSaving}>
                  <Save className="h-4 w-4" />
                  Save Contact Updates
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Confirmation Modal */}
      <Dialog
        open={Boolean(pendingValues)}
        onOpenChange={(open) => !open && setPendingValues(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-primary" />
              Confirm Contact Details Update
            </DialogTitle>
            <DialogDescription>
              Your updated phone, email, and permanent address will immediately sync across your resident record for {profile.propertyName}.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingValues(null)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={isSaving}
              onClick={() => void handleConfirmSave()}
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm &amp; Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
