"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  BedDouble,
  Building2,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Lock,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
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
import { formatDateLabel, formatWholeMoney } from "@/lib/utils/format";
import {
  residentMoveOutRequestSchema,
  residentPortalService,
  residentRenewalRequestSchema,
  type ResidentMoveOutRequestFormValues,
  type ResidentRenewalRequestFormValues,
  type ResidentStayDetailsDto,
} from "@/modules/residents";

export function ResidentStayView() {
  const { refreshResidentContext } = useResidentPortal();
  const { notify } = useToast();

  const [stay, setStay] = React.useState<ResidentStayDetailsDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [renewalDialogOpen, setRenewalDialogOpen] = React.useState(false);

  const loadStay = React.useCallback(async () => {
    const res = await residentPortalService.getStayDetails();
    if (!res.success) {
      setErrorMessage(res.error.message);
      setRequestId(res.requestId);
      setIsLoading(false);
      return;
    }
    setErrorMessage(null);
    setStay(res.data);
    setRequestId(res.requestId);
    setIsLoading(false);
  }, []);

  React.useEffect(() => {
    let active = true;
    async function init() {
      const res = await residentPortalService.getStayDetails();
      if (!active) return;
      if (!res.success) {
        setErrorMessage(res.error.message);
        setRequestId(res.requestId);
        setIsLoading(false);
        return;
      }
      setErrorMessage(null);
      setStay(res.data);
      setRequestId(res.requestId);
      setIsLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  const handleWithdrawMoveOut = async (reqId: string) => {
    const res = await residentPortalService.cancelPendingMoveOutRequest(reqId);
    if (!res.success) {
      notify({
        variant: "error",
        title: "Could not withdraw notice request",
        description: res.error.message,
      });
      return;
    }
    notify({
      variant: "default",
      title: "Move-out request withdrawn",
      description: `${res.data.requestReference} has been withdrawn.`,
    });
    await Promise.all([loadStay(), refreshResidentContext()]);
  };

  const handleWithdrawRenewal = async (reqId: string) => {
    const res = await residentPortalService.cancelPendingRenewalRequest(reqId);
    if (!res.success) {
      notify({
        variant: "error",
        title: "Could not withdraw extension request",
        description: res.error.message,
      });
      return;
    }
    notify({
      variant: "default",
      title: "Extension request withdrawn",
      description: `${res.data.requestReference} has been withdrawn cleanly.`,
    });
    await Promise.all([loadStay(), refreshResidentContext()]);
  };

  if (isLoading && !stay) {
    return (
      <div className="space-y-4">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (errorMessage || !stay) {
    return (
      <ErrorState
        message={errorMessage ?? "Unable to load stay details."}
        requestId={requestId}
        onRetry={() => void loadStay()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            My Stay · {stay.residentReference}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {stay.property.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {stay.property.locality}, {stay.property.city} · {stay.property.accommodationTypeLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <StatusBadge status={stay.residentStatus} />
          {stay.canSubmitRenewalRequest && (
            <Button variant="primary" onClick={() => setRenewalDialogOpen(true)}>
              <CalendarClock className="h-4 w-4" />
              Request Stay Extension
            </Button>
          )}
          {stay.canSubmitMoveOutRequest && (
            <Button variant="outline" onClick={() => setDialogOpen(true)}>
              <CalendarClock className="h-4 w-4" />
              Request Move-Out Notice
            </Button>
          )}
        </div>
      </div>

      {/* Read-only protection callout */}
      <div className="flex items-start gap-2.5 rounded-[14px] border border-border bg-muted/35 p-3.5 text-xs text-muted-foreground">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span>
          Room allocations, bed numbers, rent rates, and stay lifecycle changes are controlled by property administration. Contact your property desk if a room transfer or extension is needed.
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Room & Bed Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BedDouble className="h-4 w-4 text-primary" />
              Room &amp; Bed Assignment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-border py-2">
              <span className="text-muted-foreground">Room category</span>
              <span className="font-semibold text-foreground">{stay.roomCategoryName}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border py-2">
              <span className="text-muted-foreground">Sharing &amp; billing mode</span>
              <span className="font-semibold text-foreground">
                {stay.sharingLabel} ·{" "}
                {stay.occupancyMode === "EXCLUSIVE_ROOM" ? "Exclusive Room" : "Per Bed"}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-border py-2">
              <span className="text-muted-foreground">Physical room number</span>
              <span className="font-semibold text-foreground">
                {stay.assignedRoomNo ?? "Pending check-in allocation"}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-border py-2">
              <span className="text-muted-foreground">Assigned bed</span>
              <span className="font-semibold text-foreground">
                {stay.assignedBedLabel ??
                  (stay.occupancyMode === "EXCLUSIVE_ROOM" ? "Full Room" : "Pending allocation")}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-border py-2">
              <span className="text-muted-foreground">
                {stay.actualCheckInDate ? "Actual check-in date" : "Move-in date"}
              </span>
              <span className="font-semibold text-foreground">
                {formatDateLabel(stay.actualCheckInDate ?? stay.moveInDate)}
              </span>
            </div>
            {stay.onboardingStatusLabel && (
              <div className="flex items-center justify-between border-b border-border py-2">
                <span className="text-muted-foreground">Onboarding status</span>
                <span className="font-semibold text-foreground">
                  {stay.onboardingStatusLabel}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between border-b border-border py-2">
              <span className="text-muted-foreground">Expected move-out</span>
              <span className="font-semibold text-foreground">
                {stay.expectedMoveOutDate
                  ? formatDateLabel(stay.expectedMoveOutDate)
                  : "Open-ended / Monthly renewal"}
              </span>
            </div>
            {stay.actualMoveOutDate && (
              <div className="flex items-center justify-between py-2">
                <span className="text-muted-foreground">Actual checkout date</span>
                <span className="font-semibold text-foreground">
                  {formatDateLabel(stay.actualMoveOutDate)}
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tariff, Services & Contact Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-4 w-4 text-primary" />
              Tariff, Services &amp; Property Desk
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-[14px] border border-border bg-muted/25 p-3.5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Monthly Rent
                </p>
                <p className="mt-1 staynest-money text-xl font-extrabold text-foreground">
                  {formatWholeMoney(stay.monthlyRent)}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Security Deposit
                </p>
                <p className="mt-1 staynest-money text-xl font-extrabold text-foreground">
                  {stay.securityDeposit !== undefined
                    ? formatWholeMoney(stay.securityDeposit)
                    : "Per agreement"}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Included Services
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {stay.includedServices.length > 0 ? (
                  stay.includedServices.map((svc) => (
                    <Badge key={svc} variant="lilac">
                      {svc}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Standard accommodation utilities apply per property policy.
                  </span>
                )}
              </div>
            </div>

            {stay.residentStatus === "MOVED_OUT" && (
              <div className="rounded-[12px] border border-emerald-300 bg-emerald-50/75 px-3 py-2 text-xs text-emerald-900">
                Stay completed
                {stay.actualMoveOutDate
                  ? ` on ${formatDateLabel(stay.actualMoveOutDate)}`
                  : ""}
                . Historical stay and payment records remain available read-only; new
                operational requests are closed.
              </div>
            )}

            <div className="rounded-[12px] border border-border bg-card p-3 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Property Contact &amp; Address
              </p>
              <p className="text-xs text-muted-foreground">{stay.property.publicAddressNote}</p>
              <p className="flex items-center gap-2 pt-1 text-xs font-semibold text-foreground">
                <Phone className="h-3.5 w-3.5 text-primary" />
                <span>{stay.property.contactPhone}</span>
                {stay.property.contactEmail && <span>· {stay.property.contactEmail}</span>}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stay Extension / Renewal History */}
      {stay.renewalRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Stay Extension &amp; Renewal Requests
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {stay.renewalRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-border bg-muted/20 px-4 py-3 text-sm"
              >
                <div className="space-y-0.5">
                  <p className="font-semibold text-foreground">
                    <span className="font-mono">{req.requestReference}</span> · Extend from{" "}
                    {formatDateLabel(req.previousEndDate)} to{" "}
                    {formatDateLabel(req.requestedNewEndDate)} (+{req.additionalDays} days)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Estimate:{" "}
                    {req.estimatedExtensionAmount !== undefined
                      ? `${formatWholeMoney(req.estimatedExtensionAmount)} (${req.status === "APPROVED" ? "Approved dates applied" : "Estimate until approved"})`
                      : "Manual pricing review"}
                    {req.residentNote ? ` · Note: ${req.residentNote}` : ""}
                  </p>
                  {req.rejectionReason && (
                    <p className="text-xs text-red-700">
                      Rejection reason: {req.rejectionReason}
                    </p>
                  )}
                  {req.reviewedAtIso && (
                    <p className="text-[11px] text-muted-foreground">
                      Decision updated: {formatDateLabel(req.reviewedAtIso.slice(0, 10))}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={req.status} />
                  {req.status === "PENDING_OWNER_REVIEW" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleWithdrawRenewal(req.id)}
                    >
                      Withdraw
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Move-out Notice History */}
      {stay.moveOutRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Submitted Move-Out Notice Requests</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {stay.moveOutRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-border bg-muted/20 px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-foreground">
                    <span className="font-mono">{req.requestReference}</span> · Requested target:{" "}
                    {formatDateLabel(req.expectedMoveOutDate)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{req.reason}</p>
                  {req.reviewedAtIso && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Decision updated: {formatDateLabel(req.reviewedAtIso.slice(0, 10))}
                      {req.actualCheckoutDate
                        ? ` · Actual checkout: ${formatDateLabel(req.actualCheckoutDate)}`
                        : ""}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={req.status} />
                  {req.checkoutStatus && <StatusBadge status={req.checkoutStatus} />}
                  {req.status === "PENDING_OWNER_REVIEW" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleWithdrawMoveOut(req.id)}
                    >
                      Withdraw
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* House Rules Summary */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Property House Rules Summary
          </CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/portal/notices">View Notices &amp; Info</Link>
          </Button>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          {[
            { label: "Visitors", value: stay.houseRules.visitorPolicy },
            { label: "Entry Timing", value: stay.houseRules.entryTiming },
            { label: "Meals & Dining", value: stay.houseRules.foodPolicy },
            { label: "Smoking Policy", value: stay.houseRules.smokingPolicy },
            { label: "Notice & Cancellation", value: stay.houseRules.cancellationPolicy },
          ]
            .filter((item) => item.value)
            .map((item) => (
              <div key={item.label} className="rounded-[12px] border border-border bg-muted/20 p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  {item.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-foreground">{item.value}</p>
              </div>
            ))}
        </CardContent>
      </Card>

      {dialogOpen && (
        <MoveOutNoticeDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          defaultDate={stay.expectedMoveOutDate}
          onSubmitted={async (ref) => {
            notify({
              variant: "success",
              title: "Move-out notice request submitted",
              description: `Reference ${ref} logged for Owner review. Your room & bed remain occupied until formal check-out.`,
            });
            await Promise.all([loadStay(), refreshResidentContext()]);
          }}
        />
      )}

      {renewalDialogOpen && stay.expectedMoveOutDate && (
        <StayExtensionDialog
          open={renewalDialogOpen}
          onOpenChange={setRenewalDialogOpen}
          currentEndDate={stay.expectedMoveOutDate}
          monthlyRent={stay.monthlyRent}
          onSubmitted={async (ref) => {
            notify({
              variant: "success",
              title: "Stay extension request submitted",
              description: `Reference ${ref} logged for Owner review. Your stay dates remain unchanged until approved.`,
            });
            await Promise.all([loadStay(), refreshResidentContext()]);
          }}
        />
      )}
    </div>
  );
}

function MoveOutNoticeDialog({
  open,
  onOpenChange,
  defaultDate,
  onSubmitted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate?: string;
  onSubmitted: (ref: string) => Promise<void>;
}) {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<ResidentMoveOutRequestFormValues>({
    resolver: zodResolver(residentMoveOutRequestSchema),
    defaultValues: {
      expectedMoveOutDate: defaultDate ?? "",
      reason: "",
    },
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    const res = await residentPortalService.requestMoveOutNotice({
      expectedMoveOutDate: values.expectedMoveOutDate,
      reason: values.reason,
    });

    setIsSubmitting(false);

    if (!res.success) {
      setSubmitError(res.error.message);
      return;
    }

    onOpenChange(false);
    await onSubmitted(res.data.requestReference);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Request Move-Out Notice</DialogTitle>
          <DialogDescription>
            Notify the property owner of your intended departure date. Submitting this request does{" "}
            <strong className="text-foreground">not</strong> release your bed or end your stay automatically.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            id="res-mor-date"
            label="Expected Move-Out Date"
            required
            error={form.formState.errors.expectedMoveOutDate?.message}
          >
            <Input
              id="res-mor-date"
              type="date"
              {...form.register("expectedMoveOutDate")}
            />
          </FormField>

          <FormField
            id="res-mor-reason"
            label="Reason & Notes for Property Desk"
            required
            error={form.formState.errors.reason?.message}
          >
            <Textarea
              id="res-mor-reason"
              rows={3}
              placeholder="e.g. Relocating to new office campus next month; requesting 30-day notice review."
              {...form.register("reason")}
            />
          </FormField>

          <div className="flex items-start gap-2 rounded-[12px] border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              Your room/bed stays assigned until the owner verifies dues and completes official check-out.
            </span>
          </div>

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[12px] border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit Notice Request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function addDaysToIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + days));
  return dt.toISOString().slice(0, 10);
}

function computeAdditionalDays(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split("-").map(Number);
  const [ey, em, ed] = endIso.split("-").map(Number);
  if (!ey || !em || !ed) return 0;
  const startUtc = Date.UTC(sy, (sm || 1) - 1, sd || 1);
  const endUtc = Date.UTC(ey, (em || 1) - 1, ed || 1);
  return Math.max(0, Math.round((endUtc - startUtc) / 86_400_000));
}

function StayExtensionDialog({
  open,
  onOpenChange,
  currentEndDate,
  monthlyRent,
  onSubmitted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentEndDate: string;
  monthlyRent: number;
  onSubmitted: (ref: string) => Promise<void>;
}) {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<ResidentRenewalRequestFormValues>({
    resolver: zodResolver(residentRenewalRequestSchema),
    defaultValues: {
      requestedNewEndDate: addDaysToIso(currentEndDate, 30),
      note: "",
    },
  });

  const watchedNewEndDate = useWatch({
    control: form.control,
    name: "requestedNewEndDate",
  });
  const additionalDays =
    watchedNewEndDate && watchedNewEndDate > currentEndDate
      ? computeAdditionalDays(currentEndDate, watchedNewEndDate)
      : 0;
  const estimatedCost =
    monthlyRent > 0 && additionalDays > 0
      ? Math.round((monthlyRent / 30) * additionalDays)
      : undefined;

  const handleSubmit = form.handleSubmit(async (values) => {
    if (isSubmitting) return;
    if (values.requestedNewEndDate <= currentEndDate) {
      form.setError("requestedNewEndDate", {
        message: `Select a date strictly after ${currentEndDate}.`,
      });
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);

    const res = await residentPortalService.submitRenewalRequest({
      requestedNewEndDate: values.requestedNewEndDate,
      note: values.note,
    });

    setIsSubmitting(false);

    if (!res.success) {
      setSubmitError(res.error.message);
      return;
    }

    onOpenChange(false);
    await onSubmitted(res.data.requestReference);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Request Stay Extension</DialogTitle>
          <DialogDescription>
            Current stay ends on{" "}
            <strong className="text-foreground">
              {formatDateLabel(currentEndDate)}
            </strong>
            . Select a later end date for owner availability and tariff review.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            id="res-ren-date"
            label="Requested New End Date"
            required
            error={form.formState.errors.requestedNewEndDate?.message}
          >
            <Input
              id="res-ren-date"
              type="date"
              min={addDaysToIso(currentEndDate, 1)}
              {...form.register("requestedNewEndDate")}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3 rounded-[12px] border border-border bg-muted/30 p-3 text-xs">
            <div>
              <p className="text-muted-foreground">Additional Days</p>
              <p className="mt-0.5 font-bold text-foreground">
                {additionalDays > 0 ? `+${additionalDays} days` : "Select later date"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Estimated Extension Cost</p>
              <p className="staynest-money mt-0.5 font-bold text-primary">
                {estimatedCost !== undefined
                  ? `${formatWholeMoney(estimatedCost)} (Est.)`
                  : "Manual review"}
              </p>
            </div>
            <p className="col-span-2 text-[11px] text-muted-foreground">
              Illustrative estimate (30-day monthly pro-rata at{" "}
              {formatWholeMoney(monthlyRent)}/mo). Submitting does not change dates or
              create charges until approved by the Owner.
            </p>
          </div>

          <FormField
            id="res-ren-note"
            label="Optional Note to Property Owner"
            error={form.formState.errors.note?.message}
          >
            <Textarea
              id="res-ren-note"
              rows={3}
              placeholder="e.g. Project assignment extended through early February."
              {...form.register("note")}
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

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit Extension Request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
