"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Inbox,
  Loader2,
  Search,
  ShieldCheck,
  Utensils,
  XCircle,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { EmptyState } from "@/components/feedback/empty-state";
import { useToast } from "@/components/feedback/toast";
import { FormField } from "@/components/forms/form-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { formatDateLabel } from "@/lib/utils/format";
import {
  mealsService,
  type OwnerMealRequestListResultDto,
  type OwnerResidentMealRequestViewDto,
} from "@/modules/meals";
import {
  ownerRequestDecisionSchema,
  residentService,
  type OwnerMoveOutRequestListResultDto,
  type OwnerRequestDecision,
  type OwnerRequestDecisionFormValues,
  type OwnerRequestReviewFilterStatus,
  type OwnerResidentMoveOutRequestViewDto,
} from "@/modules/residents";

const STATUS_FILTER_PILLS: Array<{
  key: OwnerRequestReviewFilterStatus;
  label: string;
}> = [
  { key: "ALL", label: "All" },
  { key: "PENDING_OWNER_REVIEW", label: "Pending" },
  { key: "APPROVED", label: "Approved" },
  { key: "REJECTED", label: "Rejected" },
  { key: "WITHDRAWN", label: "Withdrawn" },
];

/* ============================================================================
 * 1. OWNER MOVE-OUT REQUESTS TAB & REVIEW DIALOG
 * ========================================================================== */
export function OwnerMoveOutRequestsTab({
  propertyId,
  data,
  statusFilter,
  searchText,
  onStatusFilterChange,
  onSearchTextChange,
  onReviewed,
}: {
  propertyId: string;
  data: OwnerMoveOutRequestListResultDto | null;
  statusFilter: OwnerRequestReviewFilterStatus;
  searchText: string;
  onStatusFilterChange: (next: OwnerRequestReviewFilterStatus) => void;
  onSearchTextChange: (next: string) => void;
  onReviewed: () => void;
}) {
  const [selectedRequest, setSelectedRequest] =
    React.useState<OwnerResidentMoveOutRequestViewDto | null>(null);

  const items = data?.items ?? [];
  const counts: Record<OwnerRequestReviewFilterStatus, number> = {
    ALL:
      (data?.pendingCount ?? 0) +
      (data?.approvedCount ?? 0) +
      (data?.rejectedCount ?? 0) +
      (data?.withdrawnCount ?? 0),
    PENDING_OWNER_REVIEW: data?.pendingCount ?? 0,
    APPROVED: data?.approvedCount ?? 0,
    REJECTED: data?.rejectedCount ?? 0,
    WITHDRAWN: data?.withdrawnCount ?? 0,
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative max-w-sm flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={searchText}
                onChange={(e) => onSearchTextChange(e.target.value)}
                placeholder="Search request ref, resident, room..."
                aria-label="Search move-out requests"
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter move-out request status">
              {STATUS_FILTER_PILLS.map((pill) => (
                <Button
                  key={pill.key}
                  type="button"
                  size="sm"
                  variant={statusFilter === pill.key ? "primary" : "outline"}
                  onClick={() => onStatusFilterChange(pill.key)}
                >
                  {pill.label} ({counts[pill.key]})
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6 text-muted-foreground" />}
          title="No move-out requests matching this filter"
          description="Resident-submitted move-out notice requests for this property appear here for Owner review."
        />
      ) : (
        <div className="space-y-3">
          {items.map((req) => (
            <Card key={req.id}>
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">
                      {req.requestReference}
                    </span>
                    <StatusBadge status={req.status} />
                    <Badge variant="neutral">
                      Stay: {req.currentResidentStatus.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  <h3 className="text-base font-bold text-foreground">
                    {req.residentName}{" "}
                    <span className="font-mono text-xs font-medium text-muted-foreground">
                      ({req.residentReference})
                    </span>
                  </h3>
                  <p className="text-sm text-muted-foreground">{req.reason}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {req.propertyName} ·{" "}
                      {req.assignedRoomNo
                        ? `${req.assignedRoomNo}${req.assignedBedLabel ? ` · ${req.assignedBedLabel}` : ""}`
                        : "Room pending"}
                    </span>
                    <span>·</span>
                    <span className="font-semibold text-foreground">
                      Requested Move-Out: {formatDateLabel(req.expectedMoveOutDate)}
                    </span>
                    <span>·</span>
                    <span>Submitted: {formatDateLabel(req.createdAtIso.slice(0, 10))}</span>
                  </div>
                  {req.ownerDecisionNote && (
                    <p className="text-xs text-foreground">
                      <strong>Owner note:</strong> {req.ownerDecisionNote}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={req.status === "PENDING_OWNER_REVIEW" ? "primary" : "outline"}
                  className="shrink-0 self-start sm:self-center"
                  onClick={() => setSelectedRequest(req)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  {req.status === "PENDING_OWNER_REVIEW" ? "Review Request" : "View Details"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {selectedRequest && (
        <OwnerMoveOutReviewDialog
          key={`${propertyId}-${selectedRequest.id}-${selectedRequest.status}`}
          propertyId={propertyId}
          request={selectedRequest}
          open={Boolean(selectedRequest)}
          onOpenChange={(open) => !open && setSelectedRequest(null)}
          onReviewed={onReviewed}
        />
      )}
    </div>
  );
}

function OwnerMoveOutReviewDialog({
  propertyId,
  request,
  open,
  onOpenChange,
  onReviewed,
}: {
  propertyId: string;
  request: OwnerResidentMoveOutRequestViewDto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReviewed: () => void;
}) {
  const { notify } = useToast();
  const [confirmDecision, setConfirmDecision] =
    React.useState<OwnerRequestDecision | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const form = useForm<OwnerRequestDecisionFormValues>({
    resolver: zodResolver(ownerRequestDecisionSchema),
    defaultValues: { decisionNote: "" },
  });

  const isPending = request.status === "PENDING_OWNER_REVIEW";

  const handleConfirm = async () => {
    if (!confirmDecision || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    const values = form.getValues();
    const res = await residentService.reviewMoveOutRequest({
      propertyId,
      requestId: request.id,
      decision: confirmDecision,
      decisionNote: values.decisionNote,
    });

    setIsSubmitting(false);

    if (!res.success) {
      setSubmitError(res.error.message);
      return;
    }

    notify({
      variant: confirmDecision === "APPROVED" ? "success" : "default",
      title:
        confirmDecision === "APPROVED"
          ? `Approved ${res.data.requestReference}`
          : `Rejected ${res.data.requestReference}`,
      description:
        confirmDecision === "APPROVED"
          ? `${res.data.residentName}'s stay moved to NOTICE_PERIOD cleanly. Assigned bed remains OCCUPIED until check-out.`
          : `${res.data.residentName}'s move-out request was declined; active stay continues unchanged.`,
    });
    onOpenChange(false);
    onReviewed();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-primary">
              {request.requestReference}
            </span>
            <StatusBadge status={request.status} />
          </div>
          <DialogTitle>Move-Out Notice Request Review</DialogTitle>
          <DialogDescription>
            {request.residentName} ({request.residentReference}) · {request.propertyName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 rounded-[14px] border border-border bg-muted/30 p-3.5 text-xs">
            <div>
              <dt className="text-muted-foreground">Room &amp; Bed</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {request.assignedRoomNo
                  ? `${request.assignedRoomNo}${request.assignedBedLabel ? ` · ${request.assignedBedLabel}` : ""}`
                  : "Unassigned"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Current Stay Status</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {request.currentResidentStatus.replace(/_/g, " ")}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Requested Move-Out Date</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {formatDateLabel(request.expectedMoveOutDate)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Submitted Date</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {formatDateLabel(request.createdAtIso.slice(0, 10))}
              </dd>
            </div>
          </dl>

          <div className="rounded-[14px] border border-border bg-card p-3.5 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Resident Reason
            </p>
            <p className="mt-1 text-foreground">{request.reason}</p>
          </div>

          <div className="flex items-start gap-2.5 rounded-[12px] border border-primary/20 bg-primary/5 p-3 text-xs text-foreground">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              <strong>Operational Boundary:</strong> Approving sets the resident&apos;s notice state only and keeps their bed <strong>OCCUPIED</strong>. Actual check-out, bed release, and deposit settlement remain separate workflows in Residents/Bookings.
            </span>
          </div>

          {isPending ? (
            <form onSubmit={(e) => e.preventDefault()} className="space-y-3">
              <FormField
                id="owner-mor-note"
                label="Optional Owner Decision Note (Internal Audit)"
                error={form.formState.errors.decisionNote?.message}
              >
                <Textarea
                  id="owner-mor-note"
                  rows={2}
                  placeholder="Optional internal note for the property audit log..."
                  {...form.register("decisionNote")}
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

              {confirmDecision ? (
                <div className="space-y-3 rounded-[14px] border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                  <p className="font-semibold">
                    Confirm {confirmDecision === "APPROVED" ? "Approval" : "Rejection"} of{" "}
                    {request.requestReference}?
                  </p>
                  <p>
                    {confirmDecision === "APPROVED"
                      ? `This records notice approval for ${request.residentName} (${formatDateLabel(request.expectedMoveOutDate)}). Occupied bed allocation will NOT be released.`
                      : `This rejects ${request.residentName}'s request and keeps their active stay unchanged.`}
                  </p>
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isSubmitting}
                      onClick={() => setConfirmDecision(null)}
                    >
                      Back
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={confirmDecision === "APPROVED" ? "primary" : "destructive"}
                      disabled={isSubmitting}
                      onClick={() => void handleConfirm()}
                    >
                      {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      {confirmDecision === "APPROVED" ? "Confirm Approve" : "Confirm Reject"}
                    </Button>
                  </div>
                </div>
              ) : (
                <DialogFooter className="pt-2">
                  <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                    Close
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => {
                      setSubmitError(null);
                      setConfirmDecision("REJECTED");
                    }}
                  >
                    <XCircle className="h-4 w-4" />
                    Reject Request
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => {
                      setSubmitError(null);
                      setConfirmDecision("APPROVED");
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve Request
                  </Button>
                </DialogFooter>
              )}
            </form>
          ) : (
            <div className="space-y-2 rounded-[14px] border border-border bg-muted/25 p-3.5 text-xs">
              <p className="flex items-center gap-1.5 font-semibold text-foreground">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Decision Recorded ({request.status})
              </p>
              {request.reviewedAtIso && (
                <p className="text-muted-foreground">
                  Reviewed: {formatDateLabel(request.reviewedAtIso.slice(0, 10))}
                  {request.reviewedBy ? ` · By ${request.reviewedBy}` : ""}
                </p>
              )}
              {request.ownerDecisionNote && (
                <p className="text-foreground">Owner note: {request.ownerDecisionNote}</p>
              )}
              <div className="flex justify-end pt-2">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ============================================================================
 * 2. OWNER MEAL REQUESTS TAB & REVIEW DIALOG
 * ========================================================================== */
export function OwnerMealRequestsTab({
  propertyId,
  data,
  statusFilter,
  searchText,
  onStatusFilterChange,
  onSearchTextChange,
  onReviewed,
}: {
  propertyId: string;
  data: OwnerMealRequestListResultDto | null;
  statusFilter: OwnerRequestReviewFilterStatus;
  searchText: string;
  onStatusFilterChange: (next: OwnerRequestReviewFilterStatus) => void;
  onSearchTextChange: (next: string) => void;
  onReviewed: () => void;
}) {
  const [selectedRequest, setSelectedRequest] =
    React.useState<OwnerResidentMealRequestViewDto | null>(null);

  const items = data?.items ?? [];
  const counts: Record<OwnerRequestReviewFilterStatus, number> = {
    ALL:
      (data?.pendingCount ?? 0) +
      (data?.approvedCount ?? 0) +
      (data?.rejectedCount ?? 0) +
      (data?.withdrawnCount ?? 0),
    PENDING_OWNER_REVIEW: data?.pendingCount ?? 0,
    APPROVED: data?.approvedCount ?? 0,
    REJECTED: data?.rejectedCount ?? 0,
    WITHDRAWN: data?.withdrawnCount ?? 0,
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative max-w-sm flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={searchText}
                onChange={(e) => onSearchTextChange(e.target.value)}
                placeholder="Search request ref, resident, plan..."
                aria-label="Search meal requests"
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter meal request status">
              {STATUS_FILTER_PILLS.map((pill) => (
                <Button
                  key={pill.key}
                  type="button"
                  size="sm"
                  variant={statusFilter === pill.key ? "primary" : "outline"}
                  onClick={() => onStatusFilterChange(pill.key)}
                >
                  {pill.label} ({counts[pill.key]})
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <EmptyState
          icon={<Utensils className="h-6 w-6 text-muted-foreground" />}
          title="No resident meal requests matching this filter"
          description="Enrollment, pause, resume, and cancellation requests submitted from Resident Portal appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((req) => (
            <Card key={req.id}>
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">
                      {req.requestReference}
                    </span>
                    <Badge variant="lilac">{req.requestType}</Badge>
                    <StatusBadge status={req.status} />
                    <Badge variant="neutral">
                      Current sub: {req.currentSubscriptionStatus}
                    </Badge>
                  </div>
                  <h3 className="text-base font-bold text-foreground">
                    {req.residentName}{" "}
                    <span className="font-mono text-xs font-medium text-muted-foreground">
                      ({req.residentReference})
                    </span>
                  </h3>
                  <p className="text-sm text-muted-foreground">{req.reason}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>{req.propertyName}</span>
                    {req.mealPlanName && (
                      <>
                        <span>·</span>
                        <span className="font-semibold text-foreground">
                          Requested Plan: {req.mealPlanName}
                        </span>
                      </>
                    )}
                    <span>·</span>
                    <span>Submitted: {formatDateLabel(req.createdAtIso.slice(0, 10))}</span>
                  </div>
                  {req.ownerDecisionNote && (
                    <p className="text-xs text-foreground">
                      <strong>Owner note:</strong> {req.ownerDecisionNote}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={req.status === "PENDING_OWNER_REVIEW" ? "primary" : "outline"}
                  className="shrink-0 self-start sm:self-center"
                  onClick={() => setSelectedRequest(req)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  {req.status === "PENDING_OWNER_REVIEW" ? "Review Request" : "View Details"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {selectedRequest && (
        <OwnerMealReviewDialog
          key={`${propertyId}-${selectedRequest.id}-${selectedRequest.status}`}
          propertyId={propertyId}
          request={selectedRequest}
          open={Boolean(selectedRequest)}
          onOpenChange={(open) => !open && setSelectedRequest(null)}
          onReviewed={onReviewed}
        />
      )}
    </div>
  );
}

function OwnerMealReviewDialog({
  propertyId,
  request,
  open,
  onOpenChange,
  onReviewed,
}: {
  propertyId: string;
  request: OwnerResidentMealRequestViewDto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReviewed: () => void;
}) {
  const { notify } = useToast();
  const [confirmDecision, setConfirmDecision] =
    React.useState<OwnerRequestDecision | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const form = useForm<OwnerRequestDecisionFormValues>({
    resolver: zodResolver(ownerRequestDecisionSchema),
    defaultValues: { decisionNote: "" },
  });

  const isPending = request.status === "PENDING_OWNER_REVIEW";

  const handleConfirm = async () => {
    if (!confirmDecision || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    const values = form.getValues();
    const res = await mealsService.reviewResidentMealRequest({
      propertyId,
      requestId: request.id,
      decision: confirmDecision,
      decisionNote: values.decisionNote,
    });

    setIsSubmitting(false);

    if (!res.success) {
      setSubmitError(res.error.message);
      return;
    }

    notify({
      variant: confirmDecision === "APPROVED" ? "success" : "default",
      title:
        confirmDecision === "APPROVED"
          ? `Approved ${res.data.requestReference}`
          : `Rejected ${res.data.requestReference}`,
      description:
        confirmDecision === "APPROVED"
          ? `${res.data.residentName}'s ${res.data.requestType.toLowerCase()} request applied cleanly without creating automatic attendance or finance charges.`
          : `${res.data.residentName}'s meal request was declined; existing subscription remains unchanged.`,
    });
    onOpenChange(false);
    onReviewed();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-primary">
              {request.requestReference}
            </span>
            <Badge variant="lilac">{request.requestType}</Badge>
            <StatusBadge status={request.status} />
          </div>
          <DialogTitle>Resident Meal Request Review</DialogTitle>
          <DialogDescription>
            {request.residentName} ({request.residentReference}) · {request.propertyName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 rounded-[14px] border border-border bg-muted/30 p-3.5 text-xs">
            <div>
              <dt className="text-muted-foreground">Request Type</dt>
              <dd className="mt-0.5 font-semibold text-foreground">{request.requestType}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Current Subscription</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {request.currentSubscriptionStatus}
                {request.currentSubscriptionPlanName
                  ? ` (${request.currentSubscriptionPlanName})`
                  : ""}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Requested Plan</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {request.mealPlanName ?? "Existing subscription"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Submitted Date</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {formatDateLabel(request.createdAtIso.slice(0, 10))}
              </dd>
            </div>
          </dl>

          <div className="rounded-[14px] border border-border bg-card p-3.5 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Resident Note
            </p>
            <p className="mt-1 text-foreground">{request.reason}</p>
            {request.dietaryPreference && (
              <p className="mt-1 text-xs text-muted-foreground">
                Dietary preference: {request.dietaryPreference}
              </p>
            )}
          </div>

          <div className="flex items-start gap-2.5 rounded-[12px] border border-primary/20 bg-primary/5 p-3 text-xs text-foreground">
            <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              <strong>Operational Boundary:</strong> Approving updates only the resident&apos;s meal subscription ({request.requestType}). It never fabricates dining attendance or creates Finance/Inventory transactions.
            </span>
          </div>

          {isPending ? (
            <form onSubmit={(e) => e.preventDefault()} className="space-y-3">
              <FormField
                id="owner-meal-note"
                label="Optional Owner Decision Note (Internal Audit)"
                error={form.formState.errors.decisionNote?.message}
              >
                <Textarea
                  id="owner-meal-note"
                  rows={2}
                  placeholder="Optional internal note for decision audit..."
                  {...form.register("decisionNote")}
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

              {confirmDecision ? (
                <div className="space-y-3 rounded-[14px] border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                  <p className="font-semibold">
                    Confirm {confirmDecision === "APPROVED" ? "Approval" : "Rejection"} of{" "}
                    {request.requestReference}?
                  </p>
                  <p>
                    {confirmDecision === "APPROVED"
                      ? `This will execute the ${request.requestType.toLowerCase()} transition on ${request.residentName}'s subscription.`
                      : `This declines the request and keeps ${request.residentName}'s current subscription intact.`}
                  </p>
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isSubmitting}
                      onClick={() => setConfirmDecision(null)}
                    >
                      Back
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={confirmDecision === "APPROVED" ? "primary" : "destructive"}
                      disabled={isSubmitting}
                      onClick={() => void handleConfirm()}
                    >
                      {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      {confirmDecision === "APPROVED" ? "Confirm Approve" : "Confirm Reject"}
                    </Button>
                  </div>
                </div>
              ) : (
                <DialogFooter className="pt-2">
                  <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                    Close
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => {
                      setSubmitError(null);
                      setConfirmDecision("REJECTED");
                    }}
                  >
                    <XCircle className="h-4 w-4" />
                    Reject Request
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => {
                      setSubmitError(null);
                      setConfirmDecision("APPROVED");
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve Request
                  </Button>
                </DialogFooter>
              )}
            </form>
          ) : (
            <div className="space-y-2 rounded-[14px] border border-border bg-muted/25 p-3.5 text-xs">
              <p className="flex items-center gap-1.5 font-semibold text-foreground">
                <Clock className="h-4 w-4 text-primary" />
                Decision Recorded ({request.status})
              </p>
              {request.reviewedAtIso && (
                <p className="text-muted-foreground">
                  Reviewed: {formatDateLabel(request.reviewedAtIso.slice(0, 10))}
                  {request.reviewedBy ? ` · By ${request.reviewedBy}` : ""}
                </p>
              )}
              {request.ownerDecisionNote && (
                <p className="text-foreground">Owner note: {request.ownerDecisionNote}</p>
              )}
              <div className="flex justify-end pt-2">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
