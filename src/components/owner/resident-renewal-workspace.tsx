"use client";

import * as React from "react";
import {
  AlertCircle,
  AlertTriangle,
  BedDouble,
  CalendarPlus,
  CheckCircle2,
  Eye,
  IndianRupee,
  Loader2,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { useToast } from "@/components/feedback/toast";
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
import { formatDateLabel, formatMoney } from "@/lib/utils/format";
import {
  residentService,
  type OwnerRenewalFilterStatus,
  type OwnerRenewalListResultDto,
  type OwnerRenewalRequestViewDto,
} from "@/modules/residents";

const RENEWAL_STATUS_PILLS: Array<{
  key: OwnerRenewalFilterStatus;
  label: string;
}> = [
  { key: "ALL", label: "All" },
  { key: "PENDING_OWNER_REVIEW", label: "Pending Review" },
  { key: "APPROVED", label: "Approved" },
  { key: "REJECTED", label: "Rejected" },
  { key: "WITHDRAWN", label: "Withdrawn" },
  { key: "EXPIRED", label: "Expired" },
];

export function OwnerRenewalsTab({
  propertyId,
  data,
  statusFilter,
  searchText,
  onStatusFilterChange,
  onSearchTextChange,
  onUpdated,
}: {
  propertyId: string;
  data: OwnerRenewalListResultDto | null;
  statusFilter: OwnerRenewalFilterStatus;
  searchText: string;
  onStatusFilterChange: (next: OwnerRenewalFilterStatus) => void;
  onSearchTextChange: (next: string) => void;
  onUpdated: () => void;
}) {
  const [selectedItem, setSelectedItem] =
    React.useState<OwnerRenewalRequestViewDto | null>(null);

  const items = data?.items ?? [];
  const totalCount =
    (data?.pendingCount ?? 0) +
    (data?.approvedCount ?? 0) +
    (data?.rejectedCount ?? 0) +
    (data?.withdrawnCount ?? 0) +
    (data?.expiredCount ?? 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Pending Review
            </p>
            <p className="font-heading mt-1 text-xl font-extrabold text-amber-700">
              {data?.pendingCount ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Awaiting availability &amp; term review
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Approved Extensions
            </p>
            <p className="font-heading mt-1 text-xl font-extrabold text-emerald-700">
              {data?.approvedCount ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Synchronized to Booking &amp; Resident stays
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Rejected
            </p>
            <p className="font-heading mt-1 text-xl font-extrabold text-foreground">
              {data?.rejectedCount ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Original stay dates preserved
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Withdrawn / Expired
            </p>
            <p className="font-heading mt-1 text-xl font-extrabold text-muted-foreground">
              {(data?.withdrawnCount ?? 0) + (data?.expiredCount ?? 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Retained in historical audit log
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="relative w-full lg:max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="owner-renewal-search"
              placeholder="Search REN ref, resident, RES ref, BK ref, room..."
              value={searchText}
              onChange={(e) => onSearchTextChange(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {RENEWAL_STATUS_PILLS.map((pill) => {
              const count =
                pill.key === "ALL"
                  ? totalCount
                  : pill.key === "PENDING_OWNER_REVIEW"
                    ? (data?.pendingCount ?? 0)
                    : pill.key === "APPROVED"
                      ? (data?.approvedCount ?? 0)
                      : pill.key === "REJECTED"
                        ? (data?.rejectedCount ?? 0)
                        : pill.key === "WITHDRAWN"
                          ? (data?.withdrawnCount ?? 0)
                          : (data?.expiredCount ?? 0);
              return (
                <Button
                  key={pill.key}
                  type="button"
                  size="sm"
                  variant={statusFilter === pill.key ? "primary" : "outline"}
                  onClick={() => onStatusFilterChange(pill.key)}
                >
                  {pill.label} ({count})
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <EmptyState
          icon={<CalendarPlus className="h-6 w-6 text-muted-foreground" />}
          title="No stay extension requests matching this filter"
          description="Active checked-in residents can request stay extensions from /portal/stay. Requests appear here with live room availability and read-only financial review."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-primary">
                        {item.requestReference}
                      </span>
                      <StatusBadge status={item.status} />
                      <StatusBadge status={item.bookingStatus} />
                      {item.status === "PENDING_OWNER_REVIEW" && (
                        <Badge
                          variant={item.availabilityCheck.isAvailable ? "lime" : "neutral"}
                        >
                          {item.availabilityCheck.isAvailable
                            ? "Bed free for extension"
                            : "Availability conflict"}
                        </Badge>
                      )}
                    </div>

                    <h3 className="font-heading text-base font-bold text-foreground">
                      {item.residentName}{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        ({item.residentReference} · {item.bookingReference})
                      </span>
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {item.propertyName} · {item.assignedRoomNo ?? "Unassigned"}
                      {item.assignedBedLabel ? ` · ${item.assignedBedLabel}` : ""} ·
                      Submitted {formatDateLabel(item.createdAtIso.slice(0, 10))}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant={
                        item.status === "PENDING_OWNER_REVIEW"
                          ? "primary"
                          : "outline"
                      }
                      onClick={() => setSelectedItem(item)}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.status === "PENDING_OWNER_REVIEW"
                        ? "Review Extension"
                        : "View Extension Record"}
                    </Button>
                  </div>
                </div>

                <div className="grid gap-2 rounded-[14px] border border-border bg-muted/25 p-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-muted-foreground">Previous Stay End</p>
                    <p className="font-semibold text-foreground">
                      {formatDateLabel(item.previousEndDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Requested New End</p>
                    <p className="font-semibold text-foreground">
                      {formatDateLabel(item.requestedNewEndDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Additional Duration</p>
                    <p className="font-semibold text-foreground">
                      +{item.additionalDays} days
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Estimated Extension Rent</p>
                    <p className="staynest-money font-semibold text-primary">
                      {item.financialReview.estimatedExtensionAmount !== undefined
                        ? `${formatMoney(item.financialReview.estimatedExtensionAmount)} (Est.)`
                        : "Manual review required"}
                    </p>
                  </div>
                </div>

                {item.status === "PENDING_OWNER_REVIEW" &&
                  item.approvalBlockers.length > 0 && (
                    <div className="flex items-start gap-2 rounded-[12px] border border-amber-300 bg-amber-50/75 px-3 py-2 text-xs text-amber-900">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                      <span>{item.approvalBlockers[0]}</span>
                    </div>
                  )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <OwnerRenewalReviewDialog
        key={selectedItem?.id ?? "closed"}
        propertyId={propertyId}
        item={selectedItem}
        onOpenChange={(open) => {
          if (!open) setSelectedItem(null);
        }}
        onUpdated={() => {
          setSelectedItem(null);
          onUpdated();
        }}
      />
    </div>
  );
}

export function OwnerRenewalReviewDialog({
  propertyId,
  item,
  onOpenChange,
  onUpdated,
}: {
  propertyId: string;
  item: OwnerRenewalRequestViewDto | null;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
}) {
  const { notify } = useToast();
  const [internalOwnerNote, setInternalOwnerNote] = React.useState(
    () => item?.internalOwnerNote ?? "",
  );
  const [rejectionReason, setRejectionReason] = React.useState(
    () => item?.rejectionReason ?? "",
  );
  const [pendingDecision, setPendingDecision] = React.useState<
    "APPROVED" | "REJECTED" | null
  >(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [inlineError, setInlineError] = React.useState<string | null>(null);
  const idempotencyRef = React.useRef<string>("");

  if (!item) return null;

  const isPending = item.status === "PENDING_OWNER_REVIEW";

  const handleRequestApprove = () => {
    setInlineError(null);
    if (!item.isEligibleForApproval) {
      setInlineError(
        item.approvalBlockers[0] ?? "Resolve blockers before approving.",
      );
      return;
    }
    setPendingDecision("APPROVED");
  };

  const handleRequestReject = () => {
    setInlineError(null);
    if (rejectionReason.trim().length < 5) {
      setInlineError(
        "Enter a clear rejection reason (at least 5 characters) before rejecting.",
      );
      return;
    }
    setPendingDecision("REJECTED");
  };

  const handleConfirmDecision = async () => {
    if (!pendingDecision || isSubmitting) return;
    setInlineError(null);
    setIsSubmitting(true);
    if (!idempotencyRef.current) {
      idempotencyRef.current = `ren_${item.id}_${pendingDecision}_${crypto.randomUUID()}`;
    }

    const res = await residentService.reviewResidentRenewal({
      propertyId,
      renewalId: item.id,
      decision: pendingDecision,
      rejectionReason:
        pendingDecision === "REJECTED" ? rejectionReason : undefined,
      internalOwnerNote,
      expectedCurrentEndDate: item.currentLiveEndDate,
      idempotencyKey: idempotencyRef.current,
    });
    setIsSubmitting(false);

    if (!res.success) {
      setInlineError(res.error.message);
      setPendingDecision(null);
      notify({
        variant: "error",
        title: "Renewal review failed",
        description: res.error.message,
      });
      return;
    }

    notify({
      variant: res.data.status === "APPROVED" ? "success" : "default",
      title:
        res.data.status === "APPROVED"
          ? `Approved extension ${res.data.requestReference}`
          : `Rejected extension ${res.data.requestReference}`,
      description:
        res.data.status === "APPROVED"
          ? `Booking & Resident end dates updated to ${formatDateLabel(res.data.requestedNewEndDate)}.`
          : "Original booking dates and stay remain unchanged.",
    });
    onUpdated();
  };

  return (
    <Dialog open={Boolean(item)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-primary">
              {item.requestReference}
            </span>
            <StatusBadge status={item.status} />
            <StatusBadge status={item.residentStatus} />
          </div>
          <DialogTitle>Stay Renewal &amp; Extension Review</DialogTitle>
          <DialogDescription>
            {item.residentName} ({item.residentReference}) · Booking{" "}
            {item.bookingReference}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Resident & Stay Information */}
          <div className="grid gap-3 rounded-[14px] border border-border bg-muted/25 p-3.5 text-xs sm:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Property &amp; Room</p>
              <p className="mt-0.5 font-semibold text-foreground">
                {item.propertyName} · {item.assignedRoomNo ?? "Unassigned"}
                {item.assignedBedLabel ? ` · ${item.assignedBedLabel}` : ""}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Planned / Actual Check-In</p>
              <p className="mt-0.5 font-semibold text-foreground">
                {formatDateLabel(item.currentCheckInDate)}
                {item.actualCheckInDate
                  ? ` (Actual: ${formatDateLabel(item.actualCheckInDate)})`
                  : ""}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Current Stay End Date</p>
              <p className="mt-0.5 font-semibold text-foreground">
                {item.currentLiveEndDate
                  ? formatDateLabel(item.currentLiveEndDate)
                  : formatDateLabel(item.previousEndDate)}
              </p>
            </div>
          </div>

          {/* Requested Extension Details */}
          <div className="space-y-2 rounded-[16px] border border-border bg-card p-4 text-xs">
            <p className="font-bold uppercase tracking-wider text-foreground">
              Requested Stay Extension
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-muted-foreground">Requested New End Date</p>
                <p className="mt-0.5 text-sm font-bold text-primary">
                  {formatDateLabel(item.requestedNewEndDate)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Additional Duration</p>
                <p className="mt-0.5 text-sm font-bold text-foreground">
                  +{item.additionalDays} days
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Submitted Date</p>
                <p className="mt-0.5 font-semibold text-foreground">
                  {formatDateLabel(item.createdAtIso.slice(0, 10))}
                </p>
              </div>
            </div>
            {item.residentNote && (
              <div className="rounded-[12px] border border-border bg-muted/20 p-2.5 text-muted-foreground">
                <strong className="text-foreground">Resident note:</strong>{" "}
                {item.residentNote}
              </div>
            )}
          </div>

          {/* Availability & Move-Out Conflict Verification */}
          <div className="space-y-2.5 rounded-[16px] border border-border bg-card p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-foreground">
                <BedDouble className="h-4 w-4 text-primary" />
                Extension Availability &amp; Move-Out Conflict Check
              </p>
              <StatusBadge
                status={
                  item.availabilityCheck.isAvailable && !item.moveOutConflict.hasConflict
                    ? "VERIFIED"
                    : "BLOCKED"
                }
              />
            </div>

            <div className="rounded-[12px] border border-border bg-muted/20 p-3">
              <p className="font-semibold text-foreground">
                {item.availabilityCheck.roomBedStatusLabel}
              </p>
              <p className="mt-0.5 text-muted-foreground">
                Window evaluated: {formatDateLabel(item.previousEndDate)} to{" "}
                {formatDateLabel(item.requestedNewEndDate)}
              </p>
            </div>

            {isPending && item.approvalBlockers.length > 0 && (
              <div className="space-y-1 rounded-[12px] border border-red-300 bg-red-50/75 p-3 text-red-900">
                <p className="flex items-center gap-1.5 font-bold">
                  <XCircle className="h-4 w-4 shrink-0" />
                  Approval Blockers Detected
                </p>
                <ul className="list-disc space-y-0.5 pl-5">
                  {item.approvalBlockers.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Read-Only Extension Pricing & Financial Review */}
          <div className="space-y-2.5 rounded-[16px] border border-border bg-card p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-foreground">
                <IndianRupee className="h-4 w-4 text-primary" />
                Extension Pricing &amp; Financial Review (Read-Only)
              </p>
              <StatusBadge
                status={
                  item.financialReview.requiresManualReview
                    ? "MANUAL_REVIEW_REQUIRED"
                    : "VERIFIED"
                }
              />
            </div>

            <div className="grid gap-2.5 rounded-[12px] border border-border bg-muted/20 p-3 sm:grid-cols-3">
              <div>
                <p className="text-muted-foreground">Monthly Tariff</p>
                <p className="staynest-money mt-0.5 font-bold text-foreground">
                  {formatMoney(item.financialReview.monthlyRent)} / mo
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Estimated Extension Rent</p>
                <p className="staynest-money mt-0.5 font-bold text-primary">
                  {item.financialReview.estimatedExtensionAmount !== undefined
                    ? `${formatMoney(item.financialReview.estimatedExtensionAmount)} (Estimate)`
                    : "Manual review required"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Booking Total / Recorded Paid</p>
                <p className="staynest-money mt-0.5 font-bold text-foreground">
                  {formatMoney(item.financialReview.totalPayableSnapshot)} /{" "}
                  {formatMoney(item.financialReview.recordedPaymentsTotal)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Security Deposit (Preserved)</p>
                <p className="staynest-money mt-0.5 font-bold text-foreground">
                  {formatMoney(item.financialReview.securityDeposit)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Current Outstanding Balance</p>
                <p className="staynest-money mt-0.5 font-bold text-foreground">
                  {formatMoney(item.financialReview.outstandingBalance)}
                </p>
              </div>
            </div>

            <div className="rounded-[12px] border border-primary/20 bg-[#EEECFF]/55 px-3 py-2 text-[11px] text-[#282277]">
              {item.financialReview.pricingNote}
            </div>
          </div>

          {/* Review Controls (Pending only) or Decision Audit */}
          {isPending ? (
            <div className="space-y-3 rounded-[16px] border border-border bg-card p-4 text-xs">
              <div>
                <label
                  htmlFor="owner-ren-internal-note"
                  className="font-semibold text-foreground"
                >
                  Optional Internal Owner Note (Private Audit Only — Never Exposed to Resident)
                </label>
                <Textarea
                  id="owner-ren-internal-note"
                  rows={2}
                  disabled={isSubmitting}
                  value={internalOwnerNote}
                  onChange={(e) => setInternalOwnerNote(e.target.value)}
                  placeholder="Internal occupancy verification note or renewal billing reminder..."
                  className="mt-1"
                />
              </div>

              <div>
                <label
                  htmlFor="owner-ren-reject-reason"
                  className="font-semibold text-foreground"
                >
                  Rejection Reason (Required if Rejecting — Shown Safely to Resident)
                </label>
                <Input
                  id="owner-ren-reject-reason"
                  disabled={isSubmitting}
                  value={rejectionReason}
                  onChange={(e) => {
                    setInlineError(null);
                    setRejectionReason(e.target.value);
                  }}
                  placeholder="e.g. Bed reserved for another confirmed booking from February onwards..."
                  className="mt-1"
                />
              </div>
            </div>
          ) : (
            <div className="rounded-[14px] border border-border bg-muted/25 p-3.5 text-xs">
              <p className="font-bold text-foreground">
                Decision Record: {item.status}
              </p>
              {item.reviewedAtIso && (
                <p className="mt-0.5 text-muted-foreground">
                  Reviewed {formatDateLabel(item.reviewedAtIso.slice(0, 10))}
                  {item.reviewedBy ? ` by ${item.reviewedBy}` : ""}
                </p>
              )}
              {item.rejectionReason && (
                <p className="mt-1 text-red-700">
                  <strong>Rejection Reason:</strong> {item.rejectionReason}
                </p>
              )}
              {item.internalOwnerNote && (
                <p className="mt-1 text-muted-foreground">
                  <strong>Internal Audit Note:</strong> {item.internalOwnerNote}
                </p>
              )}
            </div>
          )}

          {inlineError && (
            <div className="flex items-start gap-2 rounded-[12px] border border-red-300 bg-red-50/80 px-3 py-2.5 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{inlineError}</span>
            </div>
          )}

          {pendingDecision && isPending && (
            <div className="space-y-3 rounded-[14px] border border-primary/35 bg-[#EEECFF]/75 p-3.5 text-xs">
              <p className="font-bold text-[#282277]">
                {pendingDecision === "APPROVED"
                  ? `Confirm Stay Extension Approval (${item.requestReference})`
                  : `Confirm Stay Extension Rejection (${item.requestReference})`}
              </p>
              <p className="text-[#5B6074]">
                {pendingDecision === "APPROVED"
                  ? `Approving will extend Booking ${item.bookingReference} & Resident ${item.residentReference} planned end date from ${formatDateLabel(item.previousEndDate)} to ${formatDateLabel(item.requestedNewEndDate)}, while keeping resident ACTIVE, preserving original check-in date and room/bed, and leaving payment records unchanged.`
                  : "Rejecting preserves existing stay dates, active status, and current room/bed assignment."}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={pendingDecision === "APPROVED" ? "primary" : "destructive"}
                  disabled={isSubmitting}
                  onClick={() => void handleConfirmDecision()}
                >
                  {isSubmitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )}
                  {pendingDecision === "APPROVED"
                    ? "Confirm Approval"
                    : "Confirm Rejection"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => setPendingDecision(null)}
                >
                  Back
                </Button>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex-wrap gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          {isPending && !pendingDecision && (
            <>
              <Button
                type="button"
                variant="destructive"
                disabled={isSubmitting}
                onClick={handleRequestReject}
              >
                <XCircle className="h-4 w-4" />
                Reject Extension
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={isSubmitting || !item.isEligibleForApproval}
                onClick={handleRequestApprove}
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve Extension
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
