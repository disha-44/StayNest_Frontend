"use client";

import * as React from "react";
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  BedDouble,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FileWarning,
  IndianRupee,
  Loader2,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { useToast } from "@/components/feedback/toast";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import { formatDateLabel, formatMoney } from "@/lib/utils/format";
import { getTodayIsoDate } from "@/lib/validations/public-search";
import {
  residentService,
  type CheckoutRoomCondition,
  type OwnerCheckoutChecklistStateDto,
  type OwnerCheckoutFilterStatus,
  type OwnerCheckoutListResultDto,
  type OwnerCheckoutSummaryItemDto,
} from "@/modules/residents";

const CHECKOUT_STATUS_PILLS: Array<{
  key: OwnerCheckoutFilterStatus;
  label: string;
}> = [
  { key: "ALL", label: "All" },
  { key: "AWAITING_CHECKOUT", label: "Awaiting Checkout" },
  { key: "CHECKOUT_IN_PROGRESS", label: "In Progress" },
  { key: "COMPLETED", label: "Completed" },
  { key: "CANCELLED", label: "Cancelled" },
];

const ROOM_CONDITION_OPTIONS: Array<{
  value: CheckoutRoomCondition;
  label: string;
}> = [
  { value: "GOOD", label: "Good" },
  { value: "MINOR_WEAR", label: "Minor wear" },
  { value: "NEEDS_MAINTENANCE", label: "Needs maintenance" },
];

const CHECKLIST_ITEMS: Array<{
  id: string;
  key: Exclude<keyof OwnerCheckoutChecklistStateDto, "roomConditionGrade">;
  label: string;
  helper: string;
}> = [
  {
    id: "chk-identity",
    key: "identityAndBelongingsVerified",
    label: "Resident identity and belongings verified",
    helper: "Confirm resident ID and personal items have been cleared from the unit.",
  },
  {
    id: "chk-room-bed",
    key: "roomAndBedInspected",
    label: "Room and bed inspection completed",
    helper: "Inspect furniture, fixtures, mattress, and wardrobe condition.",
  },
  {
    id: "chk-keys",
    key: "keysAccessReturned",
    label: "Keys / access items returned",
    helper: "Collect room keys, smart tags, or gate passes.",
  },
  {
    id: "chk-room-condition",
    key: "roomConditionRecorded",
    label: "Room condition recorded",
    helper: "Select the handover room condition grade below.",
  },
  {
    id: "chk-dues",
    key: "outstandingDuesReviewed",
    label: "Outstanding dues reviewed",
    helper: "Verify unpaid rent or utility balances against Finance records.",
  },
  {
    id: "chk-deposit",
    key: "depositSettlementReviewed",
    label: "Deposit settlement reviewed",
    helper: "Review refundable security deposit calculation before settlement.",
  },
  {
    id: "chk-final",
    key: "finalCheckoutConfirmed",
    label: "Final checkout confirmation",
    helper: "Ready to mark resident Moved Out and release assigned bed to Available.",
  },
];

export function OwnerCheckoutTab({
  propertyId,
  data,
  residentsInNoticeCount,
  statusFilter,
  searchText,
  onStatusFilterChange,
  onSearchTextChange,
  onUpdated,
}: {
  propertyId: string;
  data: OwnerCheckoutListResultDto | null;
  residentsInNoticeCount: number;
  statusFilter: OwnerCheckoutFilterStatus;
  searchText: string;
  onStatusFilterChange: (next: OwnerCheckoutFilterStatus) => void;
  onSearchTextChange: (next: string) => void;
  onUpdated: () => void;
}) {
  const [activeItem, setActiveItem] =
    React.useState<OwnerCheckoutSummaryItemDto | null>(null);

  const items = data?.items ?? [];
  const totalCount =
    (data?.awaitingCount ?? 0) +
    (data?.inProgressCount ?? 0) +
    (data?.completedCount ?? 0) +
    (data?.cancelledCount ?? 0);

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-[16px] border border-primary/20 bg-[#EEECFF]/60 px-4 py-3 text-xs text-[#282277]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <div className="space-y-0.5">
          <p className="font-bold">
            Operational Checkout Eligibility &amp; Atomic Bed Release
          </p>
          <p className="text-[#5B6074]">
            Only residents in <span className="font-semibold text-[#191B32]">NOTICE_PERIOD</span>{" "}
            with an <span className="font-semibold text-[#191B32]">Approved</span> move-out
            request and valid room allocation can complete checkout. Completing checkout
            transitions the resident to <span className="font-semibold text-[#191B32]">MOVED_OUT</span>{" "}
            and releases their bed cleanly without altering Finance payment ledgers.
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="owner-checkout-search"
              placeholder="Search checkout ref, resident, room..."
              value={searchText}
              onChange={(e) => onSearchTextChange(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {CHECKOUT_STATUS_PILLS.map((pill) => {
              const count =
                pill.key === "ALL"
                  ? totalCount
                  : pill.key === "AWAITING_CHECKOUT"
                    ? (data?.awaitingCount ?? 0)
                    : pill.key === "CHECKOUT_IN_PROGRESS"
                      ? (data?.inProgressCount ?? 0)
                      : pill.key === "COMPLETED"
                        ? (data?.completedCount ?? 0)
                        : (data?.cancelledCount ?? 0);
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
          icon={<ClipboardCheck className="h-6 w-6 text-muted-foreground" />}
          title="No move-out checkouts matching this filter"
          description={
            residentsInNoticeCount > 0 && totalCount === 0
              ? `There ${residentsInNoticeCount === 1 ? "is" : "are"} ${residentsInNoticeCount} resident(s) in Notice Period, but operational checkout requires an approved Resident Move-Out Notice Request from Move-out requests.`
              : "Approved resident move-out requests appear here ready for room inspection, financial settlement review, and bed release."
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const pct = Math.round(
              (item.checklistCompletedCount / item.checklistTotalCount) * 100,
            );
            return (
              <Card key={item.requestId}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-primary">
                          {item.requestReference}
                        </span>
                        <StatusBadge status={item.checkoutStatus} />
                        <StatusBadge status={item.currentResidentStatus} />
                        <StatusBadge status={item.financialSummary.settlementStatus} />
                      </div>
                      <h3 className="font-heading text-base font-bold text-foreground">
                        {item.residentName}{" "}
                        <span className="text-xs font-normal text-muted-foreground">
                          ({item.residentReference})
                        </span>
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {item.propertyName} ·{" "}
                        {item.assignedRoomNo ?? "Unassigned room"}
                        {item.assignedBedLabel ? ` · ${item.assignedBedLabel}` : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          item.checkoutStatus === "COMPLETED" ||
                          item.checkoutStatus === "CANCELLED"
                            ? "outline"
                            : "primary"
                        }
                        onClick={() => setActiveItem(item)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.checkoutStatus === "COMPLETED" ||
                        item.checkoutStatus === "CANCELLED"
                          ? "View Checkout Record"
                          : item.checkoutStatus === "CHECKOUT_IN_PROGRESS"
                            ? "Continue Checkout"
                            : "Start / Inspect Checkout"}
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-2 rounded-[14px] border border-border bg-muted/25 p-3 text-xs sm:grid-cols-2 lg:grid-cols-5">
                    <div>
                      <p className="text-muted-foreground">Check-in date</p>
                      <p className="font-semibold text-foreground">
                        {formatDateLabel(item.moveInDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Approved move-out</p>
                      <p className="font-semibold text-foreground">
                        {formatDateLabel(item.approvedMoveOutDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Actual checkout</p>
                      <p className="font-semibold text-foreground">
                        {item.actualCheckoutDate
                          ? formatDateLabel(item.actualCheckoutDate)
                          : "Not completed yet"}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Outstanding / Deposit</p>
                      <p className="staynest-money font-semibold text-foreground">
                        {formatMoney(item.financialSummary.outstandingRentDue)} /{" "}
                        {item.financialSummary.securityDeposit !== undefined
                          ? formatMoney(item.financialSummary.securityDeposit)
                          : "N/A"}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span>Checklist progress</span>
                        <span className="font-semibold text-foreground">
                          {item.checklistCompletedCount}/{item.checklistTotalCount}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-border">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {!item.isEligibleForCheckout &&
                    item.checkoutStatus !== "COMPLETED" &&
                    item.checkoutStatus !== "CANCELLED" &&
                    item.eligibilityBlockers.length > 0 && (
                      <div className="flex items-start gap-2 rounded-[12px] border border-amber-300 bg-amber-50/75 px-3 py-2 text-xs text-amber-900">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                        <span>{item.eligibilityBlockers[0]}</span>
                      </div>
                    )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <OwnerCheckoutDetailDialog
        key={activeItem?.requestId ?? "closed"}
        propertyId={propertyId}
        item={activeItem}
        onOpenChange={(open) => {
          if (!open) setActiveItem(null);
        }}
        onUpdated={() => {
          setActiveItem(null);
          onUpdated();
        }}
      />
    </div>
  );
}

export function OwnerCheckoutDetailDialog({
  propertyId,
  item,
  onOpenChange,
  onUpdated,
}: {
  propertyId: string;
  item: OwnerCheckoutSummaryItemDto | null;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
}) {
  const { notify } = useToast();
  const [checklist, setChecklist] =
    React.useState<OwnerCheckoutChecklistStateDto>(() =>
      item
        ? structuredClone(item.checklist)
        : {
            identityAndBelongingsVerified: false,
            roomAndBedInspected: false,
            keysAccessReturned: false,
            roomConditionRecorded: false,
            roomConditionGrade: undefined,
            outstandingDuesReviewed: false,
            depositSettlementReviewed: false,
            finalCheckoutConfirmed: false,
          },
    );
  const [actualCheckoutDate, setActualCheckoutDate] = React.useState(
    () => item?.actualCheckoutDate ?? getTodayIsoDate(),
  );
  const [inspectionNote, setInspectionNote] = React.useState(
    () => item?.inspectionNote ?? "",
  );
  const [confirmCompleteOpen, setConfirmCompleteOpen] = React.useState(false);
  const [cancelPanelOpen, setCancelPanelOpen] = React.useState(false);
  const [cancellationReason, setCancellationReason] = React.useState(
    () => item?.cancellationReason ?? "",
  );
  const [submittingAction, setSubmittingAction] = React.useState<
    "save" | "complete" | "cancel" | null
  >(null);
  const [inlineError, setInlineError] = React.useState<string | null>(null);
  const idempotencyRef = React.useRef<string>("");

  if (!item) return null;

  const isCompleted = item.checkoutStatus === "COMPLETED";
  const isCancelled = item.checkoutStatus === "CANCELLED";
  const isLocked = isCompleted || isCancelled || !item.isEligibleForCheckout;
  const completedCount = CHECKLIST_ITEMS.filter((ci) => {
    if (ci.key === "roomConditionRecorded") {
      return checklist.roomConditionRecorded && Boolean(checklist.roomConditionGrade);
    }
    return Boolean(checklist[ci.key]);
  }).length;
  const allChecked = completedCount === CHECKLIST_ITEMS.length;

  const handleToggleChecklist = (
    key: Exclude<keyof OwnerCheckoutChecklistStateDto, "roomConditionGrade">,
    checked: boolean,
  ) => {
    setInlineError(null);
    setChecklist((prev) => ({
      ...prev,
      [key]: checked,
    }));
  };

  const handleSelectRoomCondition = (grade: CheckoutRoomCondition) => {
    if (isLocked || submittingAction !== null) return;
    setInlineError(null);
    setChecklist((prev) => ({
      ...prev,
      roomConditionGrade: grade,
      roomConditionRecorded: true,
    }));
  };

  const handleSaveProgress = async () => {
    setInlineError(null);
    setSubmittingAction("save");
    const res = await residentService.initiateOrSaveCheckoutChecklist({
      propertyId,
      requestId: item.requestId,
      checklist,
      actualCheckoutDate,
      inspectionNote,
    });
    setSubmittingAction(null);

    if (!res.success) {
      setInlineError(res.error.message);
      notify({
        variant: "error",
        title: "Could not save checkout progress",
        description: res.error.message,
      });
      return;
    }

    notify({
      variant: "success",
      title: `Saved checkout progress (${res.data.requestReference})`,
      description: `${res.data.checklistCompletedCount}/${res.data.checklistTotalCount} checks saved. Bed remains occupied until completion.`,
    });
    onUpdated();
  };

  const handleRequestComplete = () => {
    setInlineError(null);
    if (!actualCheckoutDate || actualCheckoutDate < item.moveInDate) {
      setInlineError(
        `Actual checkout date must be on or after move-in date (${item.moveInDate}).`,
      );
      return;
    }
    if (!allChecked) {
      setInlineError(
        `Complete all ${CHECKLIST_ITEMS.length} mandatory checklist items (including Room condition grade) before completing checkout.`,
      );
      return;
    }
    setConfirmCompleteOpen(true);
  };

  const handleConfirmComplete = async () => {
    setInlineError(null);
    setSubmittingAction("complete");
    if (!idempotencyRef.current) {
      idempotencyRef.current = `co_${item.requestId}_${crypto.randomUUID()}`;
    }
    const res = await residentService.completeResidentCheckout({
      propertyId,
      requestId: item.requestId,
      checklist,
      actualCheckoutDate,
      inspectionNote,
      idempotencyKey: idempotencyRef.current,
    });
    setSubmittingAction(null);

    if (!res.success) {
      setInlineError(res.error.message);
      setConfirmCompleteOpen(false);
      notify({
        variant: "error",
        title: "Checkout completion failed",
        description: res.error.message,
      });
      return;
    }

    notify({
      variant: "success",
      title: `Checkout completed for ${res.data.residentName}`,
      description: `${res.data.residentReference} marked MOVED_OUT and assigned bed released cleanly.`,
    });
    onUpdated();
  };

  const handleConfirmCancelCheckout = async () => {
    setInlineError(null);
    setSubmittingAction("cancel");
    const res = await residentService.cancelResidentCheckout({
      propertyId,
      requestId: item.requestId,
      cancellationReason,
    });
    setSubmittingAction(null);

    if (!res.success) {
      setInlineError(res.error.message);
      notify({
        variant: "error",
        title: "Could not cancel checkout",
        description: res.error.message,
      });
      return;
    }

    notify({
      variant: "default",
      title: `Checkout cancelled (${res.data.requestReference})`,
      description: "Resident status and bed allocation remain preserved.",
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
            <StatusBadge status={item.checkoutStatus} />
            <StatusBadge status={item.currentResidentStatus} />
          </div>
          <DialogTitle>Resident Move-Out &amp; Checkout Inspection</DialogTitle>
          <DialogDescription>
            {item.residentName} ({item.residentReference}) · {item.propertyName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Eligibility Blockers when applicable */}
          {!isCompleted && !isCancelled && !item.isEligibleForCheckout && (
            <div className="rounded-[14px] border border-red-300 bg-red-50/75 p-3.5 text-xs text-red-900">
              <p className="flex items-center gap-1.5 font-bold">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                Checkout Eligibility Blocker
              </p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
                {item.eligibilityBlockers.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Stay & Bed Allocation Summary */}
          <div className="grid gap-3 rounded-[14px] border border-border bg-muted/25 p-3.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Room &amp; Bed Allocation</p>
              <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-foreground">
                <BedDouble className="h-3.5 w-3.5 text-primary" />
                {item.assignedRoomNo ?? "Missing room"}
                {item.assignedBedLabel ? ` · ${item.assignedBedLabel}` : ""}
              </p>
              <div className="mt-1">
                <StatusBadge status={item.bedCurrentState ?? "MISSING"} />
              </div>
            </div>
            <div>
              <p className="text-muted-foreground">Check-In / Approved Out</p>
              <p className="mt-0.5 font-semibold text-foreground">
                In: {formatDateLabel(item.moveInDate)}
              </p>
              <p className="text-muted-foreground">
                Approved: {formatDateLabel(item.approvedMoveOutDate)}
              </p>
            </div>
            <div>
              <label
                htmlFor="owner-checkout-date"
                className="block text-muted-foreground"
              >
                Actual Checkout Date
              </label>
              <Input
                id="owner-checkout-date"
                type="date"
                value={actualCheckoutDate}
                min={item.moveInDate}
                disabled={isLocked || submittingAction !== null}
                onChange={(e) => {
                  setInlineError(null);
                  setActualCheckoutDate(e.target.value);
                }}
                className="mt-1 h-9 bg-card text-xs"
              />
            </div>
          </div>

          {/* 7-Item Inspection Checklist */}
          <div className="space-y-2.5 rounded-[16px] border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
                <ClipboardCheck className="h-4 w-4 text-primary" />
                Mandatory Checkout Checklist ({completedCount}/
                {CHECKLIST_ITEMS.length})
              </p>
              {allChecked ? (
                <Badge variant="lime">All mandatory checks verified</Badge>
              ) : (
                <Badge variant="neutral">
                  {CHECKLIST_ITEMS.length - completedCount} checks remaining
                </Badge>
              )}
            </div>

            <div className="space-y-2">
              {CHECKLIST_ITEMS.map((ci) => {
                const isChecked =
                  ci.key === "roomConditionRecorded"
                    ? checklist.roomConditionRecorded &&
                      Boolean(checklist.roomConditionGrade)
                    : Boolean(checklist[ci.key]);

                return (
                  <div
                    key={ci.key}
                    className="rounded-[12px] border border-border bg-muted/20 p-3"
                  >
                    <label
                      htmlFor={ci.id}
                      className="flex cursor-pointer items-start gap-3 text-xs"
                    >
                      <Checkbox
                        id={ci.id}
                        checked={isChecked}
                        disabled={isLocked || submittingAction !== null}
                        onCheckedChange={(val) =>
                          handleToggleChecklist(ci.key, val === true)
                        }
                        className="mt-0.5"
                      />
                      <div className="space-y-0.5">
                        <span className="font-semibold text-foreground">
                          {ci.label}
                        </span>
                        <p className="text-muted-foreground">{ci.helper}</p>
                      </div>
                    </label>

                    {ci.key === "roomConditionRecorded" && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 pl-8">
                        <span className="text-[11px] font-semibold text-muted-foreground">
                          Room Condition:
                        </span>
                        {ROOM_CONDITION_OPTIONS.map((opt) => (
                          <Button
                            key={opt.value}
                            type="button"
                            size="sm"
                            disabled={isLocked || submittingAction !== null}
                            variant={
                              checklist.roomConditionGrade === opt.value
                                ? "primary"
                                : "outline"
                            }
                            onClick={() => handleSelectRoomCondition(opt.value)}
                          >
                            {opt.label}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-1">
              <label
                htmlFor="owner-checkout-note"
                className="text-xs font-semibold text-foreground"
              >
                Optional Owner Inspection Note (Internal Audit Only — Never Exposed to Resident)
              </label>
              <Textarea
                id="owner-checkout-note"
                rows={2}
                disabled={isLocked || submittingAction !== null}
                value={inspectionNote}
                onChange={(e) => setInspectionNote(e.target.value)}
                placeholder="Note handover condition, key return verification, or items needing maintenance..."
                className="mt-1.5"
              />
            </div>
          </div>

          {/* Read-Only Financial Settlement Summary */}
          <div className="space-y-3 rounded-[16px] border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
                <IndianRupee className="h-4 w-4 text-primary" />
                Read-Only Financial Settlement Review
              </p>
              <StatusBadge status={item.financialSummary.settlementStatus} />
            </div>

            <div className="grid gap-2.5 rounded-[12px] border border-border bg-muted/25 p-3 text-xs sm:grid-cols-3">
              <div>
                <p className="text-muted-foreground">Linked Booking / Payable</p>
                <p className="staynest-money mt-0.5 font-bold text-foreground">
                  {item.financialSummary.linkedBookingReference
                    ? `${item.financialSummary.linkedBookingReference} · ${formatMoney(item.financialSummary.totalPayable ?? 0)}`
                    : "Manual stay (no linked booking)"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Recorded Payments</p>
                <p className="staynest-money mt-0.5 font-bold text-foreground">
                  {formatMoney(item.financialSummary.recordedPaymentsTotal)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Refunds Already Recorded</p>
                <p className="staynest-money mt-0.5 font-bold text-foreground">
                  {formatMoney(item.financialSummary.recordedRefundsTotal)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Outstanding Rent / Dues</p>
                <p className="staynest-money mt-0.5 font-bold text-foreground">
                  {formatMoney(item.financialSummary.outstandingRentDue)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Security Deposit</p>
                <p className="staynest-money mt-0.5 font-bold text-foreground">
                  {item.financialSummary.securityDeposit !== undefined
                    ? formatMoney(item.financialSummary.securityDeposit)
                    : "Manual review required"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Potential Refundable Balance</p>
                <p className="staynest-money mt-0.5 font-bold text-primary">
                  {item.financialSummary.potentialRefundableBalance !== undefined
                    ? formatMoney(item.financialSummary.potentialRefundableBalance)
                    : "Manual review required"}
                </p>
              </div>
            </div>

            {item.financialSummary.requiresManualReview && (
              <div className="flex items-start gap-2 rounded-[12px] border border-amber-300 bg-amber-50/75 px-3 py-2 text-xs text-amber-900">
                <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <p className="font-semibold">Manual financial review required:</p>
                  <ul className="mt-0.5 list-disc pl-4">
                    {item.financialSummary.incompleteDataReasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            <div className="rounded-[12px] border border-primary/20 bg-[#EEECFF]/55 px-3 py-2 text-[11px] text-[#282277]">
              {item.financialSummary.separationDisclaimer}
            </div>
          </div>

          {isCompleted && (
            <div className="rounded-[14px] border border-emerald-300 bg-emerald-50/75 p-3.5 text-xs text-emerald-900">
              <p className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Checkout Completed — Audit Record Preserved
              </p>
              <p className="mt-1">
                Actual Checkout Date:{" "}
                <strong>
                  {item.actualCheckoutDate
                    ? formatDateLabel(item.actualCheckoutDate)
                    : "Recorded"}
                </strong>
                {item.completedBy ? ` · Completed by ${item.completedBy}` : ""}
                {item.completedAtIso
                  ? ` on ${formatDateLabel(item.completedAtIso.slice(0, 10))}`
                  : ""}
              </p>
              {item.inspectionNote && (
                <p className="mt-1">
                  <strong>Inspection Note:</strong> {item.inspectionNote}
                </p>
              )}
            </div>
          )}

          {isCancelled && (
            <div className="rounded-[14px] border border-red-300 bg-red-50/75 p-3.5 text-xs text-red-900">
              <p className="flex items-center gap-1.5 font-bold">
                <Ban className="h-4 w-4 shrink-0" />
                Checkout Cancelled Before Completion
              </p>
              <p className="mt-1">
                {item.cancellationReason ??
                  "Cancelled prior to bed release; resident occupancy remained active/notice."}
              </p>
            </div>
          )}

          {inlineError && (
            <div className="flex items-start gap-2 rounded-[12px] border border-red-300 bg-red-50/80 px-3 py-2.5 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{inlineError}</span>
            </div>
          )}

          {confirmCompleteOpen && !isLocked && (
            <div className="space-y-3 rounded-[14px] border border-primary/35 bg-[#EEECFF]/75 p-3.5 text-xs">
              <p className="font-bold text-[#282277]">
                Confirm Atomic Checkout Completion ({item.requestReference})
              </p>
              <p className="text-[#5B6074]">
                Confirming will mark <strong>{item.residentName}</strong> as{" "}
                <strong>MOVED_OUT</strong> on{" "}
                <strong>{formatDateLabel(actualCheckoutDate)}</strong>, set{" "}
                <strong>
                  {item.assignedRoomNo}
                  {item.assignedBedLabel ? ` · ${item.assignedBedLabel}` : ""}
                </strong>{" "}
                to <strong>Available</strong>, preserve all bookings and payments, and
                prevent future checkout cancellation.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  disabled={submittingAction !== null}
                  onClick={() => void handleConfirmComplete()}
                >
                  {submittingAction === "complete" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CalendarCheck className="h-3.5 w-3.5" />
                  )}
                  Confirm Complete Checkout
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={submittingAction !== null}
                  onClick={() => setConfirmCompleteOpen(false)}
                >
                  Back
                </Button>
              </div>
            </div>
          )}

          {cancelPanelOpen && !isLocked && (
            <div className="space-y-3 rounded-[14px] border border-red-300 bg-red-50/75 p-3.5 text-xs">
              <p className="font-bold text-red-900">
                Cancel Checkout Workflow Before Completion
              </p>
              <p className="text-red-800">
                Resident remains in {item.currentResidentStatus} and occupied bed stays
                protected. Cancelled checkouts remain archived for audit.
              </p>
              <Input
                id="owner-checkout-cancel-reason"
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                placeholder="Reason for cancelling checkout (optional)..."
                className="bg-card"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={submittingAction !== null}
                  onClick={() => void handleConfirmCancelCheckout()}
                >
                  {submittingAction === "cancel" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Ban className="h-3.5 w-3.5" />
                  )}
                  Confirm Cancel Checkout
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={submittingAction !== null}
                  onClick={() => setCancelPanelOpen(false)}
                >
                  Keep Checkout Open
                </Button>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex-wrap gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={submittingAction !== null}
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          {!isLocked && !confirmCompleteOpen && !cancelPanelOpen && (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={submittingAction !== null}
                onClick={() => {
                  setInlineError(null);
                  setCancelPanelOpen(true);
                }}
              >
                <Ban className="h-4 w-4" />
                Cancel Checkout
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={submittingAction !== null}
                onClick={() => void handleSaveProgress()}
              >
                {submittingAction === "save" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Progress
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={submittingAction !== null}
                onClick={handleRequestComplete}
              >
                <CheckCircle2 className="h-4 w-4" />
                Complete Checkout
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
