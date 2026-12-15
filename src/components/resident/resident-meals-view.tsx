"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Utensils,
  XCircle,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { useResidentPortal } from "@/app/(resident)/portal/resident-context";
import { EmptyState } from "@/components/feedback/empty-state";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDateLabel, formatWholeMoney } from "@/lib/utils/format";
import {
  residentMealRequestFormSchema,
  residentPortalService,
  type ResidentMealRequestFormValues,
  type ResidentMealRequestType,
  type ResidentMealsWorkspaceDto,
} from "@/modules/residents";

export function ResidentMealsView() {
  const { refreshResidentContext } = useResidentPortal();
  const { notify } = useToast();

  const [data, setData] = React.useState<ResidentMealsWorkspaceDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);

  const [reqModalState, setReqModalState] = React.useState<{
    open: boolean;
    type: ResidentMealRequestType;
    planId?: string;
  }>({ open: false, type: "ENROLL" });

  const loadMeals = React.useCallback(async () => {
    const res = await residentPortalService.getMealsWorkspace();
    if (!res.success) {
      setErrorMessage(res.error.message);
      setRequestId(res.requestId);
      setIsLoading(false);
      return;
    }
    setErrorMessage(null);
    setData(res.data);
    setRequestId(res.requestId);
    setIsLoading(false);
  }, []);

  React.useEffect(() => {
    let active = true;
    async function init() {
      const res = await residentPortalService.getMealsWorkspace();
      if (!active) return;
      if (!res.success) {
        setErrorMessage(res.error.message);
        setRequestId(res.requestId);
        setIsLoading(false);
        return;
      }
      setErrorMessage(null);
      setData(res.data);
      setRequestId(res.requestId);
      setIsLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  const handleWithdrawRequest = async (reqId: string) => {
    const res = await residentPortalService.cancelPendingMealRequest(reqId);
    if (!res.success) {
      notify({
        variant: "error",
        title: "Could not withdraw request",
        description: res.error.message,
      });
      return;
    }
    notify({
      variant: "default",
      title: "Meal request withdrawn",
      description: `${res.data.requestReference} has been cancelled.`,
    });
    await Promise.all([loadMeals(), refreshResidentContext()]);
  };

  if (isLoading && !data) {
    return (
      <div className="space-y-4">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (errorMessage || !data) {
    return (
      <ErrorState
        message={errorMessage ?? "Unable to load meals workspace."}
        requestId={requestId}
        onRetry={() => void loadMeals()}
      />
    );
  }

  if (!data.mealsServiceEnabled) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Meals &amp; Dining · {data.propertyName}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Meals &amp; Subscriptions
          </h1>
        </div>

        <EmptyState
          icon={<Utensils className="h-6 w-6 text-muted-foreground" />}
          title="In-house meal service is currently unavailable"
          description={`${data.propertyName} has disabled in-house meal subscriptions in Property Operations Settings. ${data.mealPolicyNote}`}
        />
      </div>
    );
  }

  const pendingRequest = data.mealRequests.find(
    (r) => r.status === "PENDING_OWNER_REVIEW",
  );
  const sub = data.currentSubscription;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Meals &amp; Dining · {data.propertyName}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Meals &amp; Subscriptions
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{data.mealPolicyNote}</p>
        </div>

        {!sub &&
          data.availablePlans.length > 0 &&
          !pendingRequest &&
          data.canSubmitOperationalRequests && (
          <Button
            variant="primary"
            onClick={() =>
              setReqModalState({
                open: true,
                type: "ENROLL",
                planId: data.availablePlans[0]?.id,
              })
            }
          >
            <Utensils className="h-4 w-4" />
            Request Meal Plan
          </Button>
        )}
      </div>

      {!data.canSubmitOperationalRequests && (
        <div className="flex items-start gap-2.5 rounded-[14px] border border-border bg-muted/45 p-3.5 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            Stay status is <strong className="text-foreground">{data.residentStatus}</strong>. Meal history remains readable, while new enrollment, pause, resume, and cancellation requests are closed.
          </span>
        </div>
      )}

      {/* Pending Owner Review Notice */}
      {pendingRequest && (
        <Card className="border-amber-300 bg-amber-50/70">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <p className="font-semibold text-foreground">
                  Pending Owner Review:{" "}
                  <span className="font-mono">{pendingRequest.requestReference}</span> (
                  {pendingRequest.requestType}
                  {pendingRequest.mealPlanName ? ` · ${pendingRequest.mealPlanName}` : ""})
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Submitted {formatDateLabel(pendingRequest.createdAtIso)} —{" "}
                  Your current subscription status does not change until reviewed by the property team.
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleWithdrawRequest(pendingRequest.id)}
            >
              <XCircle className="h-3.5 w-3.5" />
              Withdraw Request
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Active Subscription & Available Plans */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">Your Meal Subscription</CardTitle>
            {sub ? (
              <StatusBadge status={sub.status} />
            ) : (
              <Badge variant="neutral">Not Subscribed</Badge>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {sub ? (
              <>
                <div className="rounded-[14px] border border-border bg-muted/25 p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-base font-bold text-foreground">{sub.mealPlanName}</p>
                    <p className="staynest-money text-lg font-extrabold text-primary">
                      {formatWholeMoney(sub.planPrice)}/{sub.billingInterval.toLowerCase()}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Ref: <span className="font-mono">{sub.subscriptionReference}</span> · Start:{" "}
                    {formatDateLabel(sub.startDate)}
                    {sub.endDate ? ` · End: ${formatDateLabel(sub.endDate)}` : ""}
                  </p>
                  {sub.notes && (
                    <p className="mt-2 text-xs text-muted-foreground">Preference: {sub.notes}</p>
                  )}
                </div>

                {!pendingRequest && data.canSubmitOperationalRequests && (
                  <div className="flex flex-wrap gap-2">
                    {sub.status === "ACTIVE" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setReqModalState({ open: true, type: "PAUSE", planId: sub.mealPlanId })
                        }
                      >
                        Request Pause
                      </Button>
                    )}
                    {sub.status === "PAUSED" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setReqModalState({ open: true, type: "RESUME", planId: sub.mealPlanId })
                        }
                      >
                        Request Resume
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setReqModalState({ open: true, type: "CANCEL", planId: sub.mealPlanId })
                      }
                    >
                      Request Cancellation
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-[14px] border border-dashed border-border p-5 text-center">
                <p className="text-sm font-semibold text-foreground">
                  You do not have an active meal subscription
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Choose a dining plan below to send an enrollment request for owner approval.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Available Property Meal Plans</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.availablePlans.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No active meal plans configured for {data.propertyName}.
              </p>
            ) : (
              data.availablePlans.map((plan) => (
                <div
                  key={plan.id}
                  className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-card p-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-foreground">{plan.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {plan.description} · Slots: {plan.includedSlots.join(", ")}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="staynest-money text-sm font-extrabold text-foreground">
                      {formatWholeMoney(plan.monthlyPrice)}
                    </span>
                    {!sub && !pendingRequest && data.canSubmitOperationalRequests && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setReqModalState({
                            open: true,
                            type: "ENROLL",
                            planId: plan.id,
                          })
                        }
                      >
                        Request Plan
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Published Weekly Menu */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarDays className="h-4 w-4 text-primary" />
            Published Weekly Menu
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.weeklySchedules.length === 0 ? (
            <p className="rounded-[12px] border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
              No published menu schedules available for this week yet.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.weeklySchedules.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-[14px] border border-border bg-muted/20 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-primary">
                      {entry.dayLabel} · {entry.slotLabel}
                    </span>
                    <StatusBadge status={`DIET_${entry.dietType}`} showDot={false} />
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-foreground">{entry.mealName}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{entry.description}</p>
                  <p className="mt-2 text-[11px] font-medium text-muted-foreground">
                    {formatDateLabel(entry.scheduleDate)} · {entry.timeWindow}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Explicit Attendance Logs (Separated from subscriptions) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dining Attendance Logs</CardTitle>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-primary" />
            Shows explicitly recorded dining hall entries only (subscriptions never auto-mark attendance).
          </p>
        </CardHeader>
        <CardContent>
          {data.attendanceHistory.length === 0 ? (
            <p className="rounded-[12px] border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
              No meal attendance entries recorded yet for your account.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.attendanceHistory.map((att) => (
                <div
                  key={att.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border bg-card px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-foreground">
                      {formatDateLabel(att.attendanceDate)} · {att.slotLabel}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono">{att.attendanceReference}</span>
                      {att.notes ? ` · ${att.notes}` : ""}
                    </p>
                  </div>
                  <StatusBadge status={att.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {data.mealRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Submitted Meal Change Requests</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.mealRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border bg-card px-3.5 py-2.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-foreground">
                    <span className="font-mono text-xs text-primary">{req.requestReference}</span> ·{" "}
                    {req.requestType}
                    {req.mealPlanName ? ` (${req.mealPlanName})` : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{req.reason}</p>
                  {req.reviewedAtIso && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Reviewed: {formatDateLabel(req.reviewedAtIso.slice(0, 10))}
                    </p>
                  )}
                </div>
                <StatusBadge status={req.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {reqModalState.open && (
        <ResidentMealRequestDialog
          open={reqModalState.open}
          onOpenChange={(open) => setReqModalState((prev) => ({ ...prev, open }))}
          requestType={reqModalState.type}
          defaultPlanId={reqModalState.planId}
          plans={data.availablePlans}
          onSubmitted={async (ref) => {
            notify({
              variant: "success",
              title: "Meal request submitted for owner review",
              description: `Reference ${ref} logged. Subscription changes only apply once confirmed by property management.`,
            });
            await Promise.all([loadMeals(), refreshResidentContext()]);
          }}
        />
      )}
    </div>
  );
}

function ResidentMealRequestDialog({
  open,
  onOpenChange,
  requestType,
  defaultPlanId,
  plans,
  onSubmitted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestType: ResidentMealRequestType;
  defaultPlanId?: string;
  plans: ResidentMealsWorkspaceDto["availablePlans"];
  onSubmitted: (ref: string) => Promise<void>;
}) {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<ResidentMealRequestFormValues>({
    resolver: zodResolver(residentMealRequestFormSchema),
    defaultValues: {
      requestType,
      mealPlanId: defaultPlanId ?? plans[0]?.id ?? "",
      preferredStartDate: "",
      dietaryPreference: "",
      reason: "",
    },
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    const res = await residentPortalService.submitMealRequest({
      requestType: values.requestType,
      mealPlanId: values.mealPlanId,
      preferredStartDate: values.preferredStartDate,
      dietaryPreference: values.dietaryPreference,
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

  const actionLabel: Record<ResidentMealRequestType, string> = {
    ENROLL: "Request Meal Plan Enrollment",
    PAUSE: "Request Subscription Pause",
    RESUME: "Request Subscription Resume",
    CANCEL: "Request Plan Cancellation",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{actionLabel[requestType]}</DialogTitle>
          <DialogDescription>
            Submit your dining preference request for Owner review. No billing or attendance change occurs automatically.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {requestType === "ENROLL" && (
            <>
              <FormField
                id="res-meal-plan"
                label="Select Meal Plan"
                required
                error={form.formState.errors.mealPlanId?.message}
              >
                <Controller
                  name="mealPlanId"
                  control={form.control}
                  render={({ field }) => (
                    <Select value={field.value || ""} onValueChange={field.onChange}>
                      <SelectTrigger id="res-meal-plan">
                        <SelectValue placeholder="Choose a plan" />
                      </SelectTrigger>
                      <SelectContent>
                        {plans.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name} ({formatWholeMoney(p.monthlyPrice)}/mo)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField
                id="res-meal-start"
                label="Preferred Start Date (Optional)"
                error={form.formState.errors.preferredStartDate?.message}
              >
                <Input
                  id="res-meal-start"
                  type="date"
                  {...form.register("preferredStartDate")}
                />
              </FormField>

              <FormField
                id="res-meal-diet"
                label="Dietary Note (Optional)"
                error={form.formState.errors.dietaryPreference?.message}
              >
                <Input
                  id="res-meal-diet"
                  placeholder="e.g. Vegetarian low-spice dinner"
                  {...form.register("dietaryPreference")}
                />
              </FormField>
            </>
          )}

          <FormField
            id="res-meal-reason"
            label="Notes / Reason for Property Team"
            required
            error={form.formState.errors.reason?.message}
          >
            <Textarea
              id="res-meal-reason"
              rows={3}
              placeholder="Explain dates or preferences for your meal plan request..."
              {...form.register("reason")}
            />
          </FormField>

          <div className="flex items-start gap-2 rounded-[12px] border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>Requests are logged for owner confirmation; subscriptions never auto-activate here.</span>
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
              Submit Request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
