"use client";

import * as React from "react";
import {
  AlertCircle,
  AlertTriangle,
  BedDouble,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FileCheck2,
  IndianRupee,
  Loader2,
  Save,
  Search,
  ShieldCheck,
  UserCheck,
  XCircle,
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
  type OnboardingDocumentReviewStatus,
  type OnboardingDocumentType,
  type OwnerCheckInChecklistStateDto,
  type OwnerOnboardingFilterStatus,
  type OwnerOnboardingListResultDto,
  type OwnerOnboardingSummaryItemDto,
} from "@/modules/residents";

const ONBOARDING_FILTER_PILLS: Array<{
  key: OwnerOnboardingFilterStatus;
  label: string;
}> = [
  { key: "ALL", label: "All" },
  { key: "AWAITING_ONBOARDING", label: "Awaiting Onboarding" },
  { key: "DOCUMENTS_PENDING", label: "Documents Pending" },
  { key: "PAYMENT_REVIEW", label: "Payment Review" },
  { key: "READY_FOR_CHECKIN", label: "Ready for Check-In" },
  { key: "CHECKED_IN", label: "Checked In" },
  { key: "BLOCKED", label: "Blocked" },
];

const CHECKIN_CHECKLIST_ITEMS: Array<{
  id: string;
  key: keyof OwnerCheckInChecklistStateDto;
  label: string;
}> = [
  {
    id: "chk-ci-identity",
    key: "residentIdentityVerified",
    label: "Resident identity and details verified",
  },
  {
    id: "chk-ci-docs",
    key: "requiredDocumentsReviewed",
    label: "Required documents reviewed",
  },
  {
    id: "chk-ci-booking",
    key: "bookingAndDateVerified",
    label: "Booking and check-in date verified",
  },
  {
    id: "chk-ci-room",
    key: "roomBedAllocationConfirmed",
    label: "Room and bed allocation confirmed",
  },
  {
    id: "chk-ci-payment",
    key: "paymentDepositReviewed",
    label: "Payment and deposit status reviewed",
  },
  {
    id: "chk-ci-keys",
    key: "keysAccessHandedOver",
    label: "Keys / access information handed over",
  },
  {
    id: "chk-ci-final",
    key: "finalCheckInConfirmed",
    label: "Final check-in confirmation",
  },
];

export function OwnerOnboardingCheckInTab({
  propertyId,
  data,
  statusFilter,
  searchText,
  onStatusFilterChange,
  onSearchTextChange,
  onUpdated,
}: {
  propertyId: string;
  data: OwnerOnboardingListResultDto | null;
  statusFilter: OwnerOnboardingFilterStatus;
  searchText: string;
  onStatusFilterChange: (next: OwnerOnboardingFilterStatus) => void;
  onSearchTextChange: (next: string) => void;
  onUpdated: () => void;
}) {
  const [selectedItem, setSelectedItem] =
    React.useState<OwnerOnboardingSummaryItemDto | null>(null);

  const items = data?.items ?? [];
  const totalCount =
    (data?.awaitingCount ?? 0) +
    (data?.documentsPendingCount ?? 0) +
    (data?.paymentReviewCount ?? 0) +
    (data?.readyForCheckInCount ?? 0) +
    (data?.checkedInCount ?? 0) +
    (data?.blockedCount ?? 0);

  return (
    <div className="space-y-4">
      {/* Compact Pipeline KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Awaiting / In Review
            </p>
            <p className="font-heading mt-1 text-xl font-extrabold text-foreground">
              {(data?.awaitingCount ?? 0) +
                (data?.documentsPendingCount ?? 0) +
                (data?.paymentReviewCount ?? 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Pending resident info, docs, or review
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Ready for Check-In
            </p>
            <p className="font-heading mt-1 text-xl font-extrabold text-primary">
              {data?.readyForCheckInCount ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              All pre-check-in gates cleared
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Checked In
            </p>
            <p className="font-heading mt-1 text-xl font-extrabold text-emerald-700">
              {data?.checkedInCount ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Active stays synchronized
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Blocked
            </p>
            <p className="font-heading mt-1 text-xl font-extrabold text-amber-700">
              {data?.blockedCount ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Missing allocation, status, or rejection
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search & Status Filters */}
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="relative w-full lg:max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="owner-onboarding-search"
              placeholder="Search resident, BK ref, ONB ref, RES ref, room..."
              value={searchText}
              onChange={(e) => onSearchTextChange(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {ONBOARDING_FILTER_PILLS.map((pill) => {
              const count =
                pill.key === "ALL"
                  ? totalCount
                  : pill.key === "AWAITING_ONBOARDING"
                    ? (data?.awaitingCount ?? 0)
                    : pill.key === "DOCUMENTS_PENDING"
                      ? (data?.documentsPendingCount ?? 0)
                      : pill.key === "PAYMENT_REVIEW"
                        ? (data?.paymentReviewCount ?? 0)
                        : pill.key === "READY_FOR_CHECKIN"
                          ? (data?.readyForCheckInCount ?? 0)
                          : pill.key === "CHECKED_IN"
                            ? (data?.checkedInCount ?? 0)
                            : (data?.blockedCount ?? 0);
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
          icon={<UserCheck className="h-6 w-6 text-muted-foreground" />}
          title="No onboarding records matching this filter"
          description="Confirmed and active property bookings appear here for resident linking, document checks, allocation validation, and atomic check-in."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const pct = Math.round(
              (item.stages.completedStagesCount / item.stages.totalStagesCount) * 100,
            );
            return (
              <Card key={item.bookingId}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-primary">
                          {item.bookingReference}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {item.onboardingReference}
                        </span>
                        <StatusBadge status={item.overallStatus} />
                        <StatusBadge status={item.bookingStatus} />
                        {item.checkInEligible ? (
                          <Badge variant="lime">Check-in eligible</Badge>
                        ) : item.overallStatus !== "CHECKED_IN" ? (
                          <Badge variant="neutral">Pre-checks required</Badge>
                        ) : null}
                      </div>

                      <h3 className="font-heading text-base font-bold text-foreground">
                        {item.residentName}{" "}
                        <span className="text-xs font-normal text-muted-foreground">
                          ({item.residentReference ?? "Resident link pending"})
                        </span>
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {item.propertyName} · {item.roomCategoryName} ·{" "}
                        {item.assignedRoomNo ?? "Unassigned room"}
                        {item.assignedBedLabel ? ` · ${item.assignedBedLabel}` : ""}
                      </p>
                    </div>

                    <div className="shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          item.overallStatus === "CHECKED_IN" ? "outline" : "primary"
                        }
                        onClick={() => setSelectedItem(item)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.overallStatus === "CHECKED_IN"
                          ? "View Onboarding Record"
                          : item.checkInEligible
                            ? "Check In Resident"
                            : "Review Onboarding"}
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-2 rounded-[14px] border border-border bg-muted/25 p-3 text-xs sm:grid-cols-2 lg:grid-cols-5">
                    <div>
                      <p className="text-muted-foreground">Planned Check-In</p>
                      <p className="font-semibold text-foreground">
                        {formatDateLabel(item.plannedCheckInDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Documents</p>
                      <div className="mt-0.5">
                        <StatusBadge status={item.documentSummaryStatus} />
                      </div>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Payment Review</p>
                      <div className="mt-0.5">
                        <StatusBadge status={item.paymentReviewStatus} />
                      </div>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Total / Paid</p>
                      <p className="staynest-money font-semibold text-foreground">
                        {formatMoney(item.paymentSummary.totalPayable)} /{" "}
                        {formatMoney(item.paymentSummary.recordedPaymentsTotal)}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span>Stage Progress</span>
                        <span className="font-semibold text-foreground">
                          {item.stages.completedStagesCount}/{item.stages.totalStagesCount}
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

                  {item.eligibilityBlockers.length > 0 &&
                    item.overallStatus !== "CHECKED_IN" && (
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

      <OwnerOnboardingDetailDialog
        key={selectedItem?.bookingId ?? "closed"}
        propertyId={propertyId}
        item={selectedItem}
        onOpenChange={(open) => {
          if (!open) setSelectedItem(null);
        }}
        onUpdated={(next) => {
          if (next) {
            setSelectedItem(next);
          } else {
            setSelectedItem(null);
          }
          onUpdated();
        }}
      />
    </div>
  );
}

export function OwnerOnboardingDetailDialog({
  propertyId,
  item,
  onOpenChange,
  onUpdated,
}: {
  propertyId: string;
  item: OwnerOnboardingSummaryItemDto | null;
  onOpenChange: (open: boolean) => void;
  onUpdated: (updatedItem: OwnerOnboardingSummaryItemDto | null) => void;
}) {
  const { notify } = useToast();

  // Resident verification inputs
  const [resName, setResName] = React.useState(() => item?.residentName ?? "");
  const [resPhone, setResPhone] = React.useState(() => item?.residentPhone ?? "");
  const [resEmail, setResEmail] = React.useState(() => item?.residentEmail ?? "");
  const [emName, setEmName] = React.useState(
    () => item?.emergencyContactName ?? "",
  );
  const [emPhone, setEmPhone] = React.useState(
    () => item?.emergencyContactPhone ?? "",
  );
  const [emRelation, setEmRelation] = React.useState(
    () => item?.emergencyContactRelation ?? "",
  );

  // Per-document review notes
  const [docNotes, setDocNotes] = React.useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const d of item?.documents ?? []) {
      initial[d.type] = d.reviewNote ?? "";
    }
    return initial;
  });

  // Check-in checklist + actual date + internal note
  const [checklist, setChecklist] = React.useState<OwnerCheckInChecklistStateDto>(
    () =>
      item
        ? structuredClone(item.checklist)
        : {
            residentIdentityVerified: false,
            requiredDocumentsReviewed: false,
            bookingAndDateVerified: false,
            roomBedAllocationConfirmed: false,
            paymentDepositReviewed: false,
            keysAccessHandedOver: false,
            finalCheckInConfirmed: false,
          },
  );
  const [actualCheckInDate, setActualCheckInDate] = React.useState(
    () => item?.actualCheckInDate ?? getTodayIsoDate(),
  );
  const [internalOwnerNote, setInternalOwnerNote] = React.useState(
    () => item?.internalOwnerNote ?? "",
  );
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [busyAction, setBusyAction] = React.useState<string | null>(null);
  const [inlineError, setInlineError] = React.useState<string | null>(null);
  const idempotencyRef = React.useRef<string>("");

  if (!item) return null;

  const isCheckedIn = item.overallStatus === "CHECKED_IN";
  const isTerminalBlocked =
    item.bookingStatus === "CANCELLED" ||
    item.bookingStatus === "REJECTED" ||
    item.bookingStatus === "CHECKED_OUT";
  const isReadOnly = isCheckedIn || isTerminalBlocked;

  const completedChecklistCount = CHECKIN_CHECKLIST_ITEMS.filter((ci) =>
    Boolean(checklist[ci.key]),
  ).length;
  const allChecklistChecked = completedChecklistCount === CHECKIN_CHECKLIST_ITEMS.length;

  const stageRows = [
    { label: "1. Booking verified", done: item.stages.bookingVerified },
    { label: "2. Resident info verified", done: item.stages.residentInfoVerified },
    { label: "3. Documents reviewed", done: item.stages.documentsReviewed },
    { label: "4. Room & bed verified", done: item.stages.roomAllocationVerified },
    { label: "5. Payment & deposit reviewed", done: item.stages.paymentReviewed },
    { label: "6. Checklist completed", done: item.stages.checklistCompleted },
    { label: "7. Final check-in confirmed", done: item.stages.finalCheckedIn },
  ];

  const handleVerifyResident = async () => {
    setInlineError(null);
    setBusyAction("resident");
    const res = await residentService.verifyOrLinkOnboardingResident({
      propertyId,
      bookingId: item.bookingId,
      fullName: resName,
      phone: resPhone,
      email: resEmail,
      emergencyContactName: emName,
      emergencyContactPhone: emPhone,
      emergencyContactRelation: emRelation,
    });
    setBusyAction(null);
    if (!res.success) {
      setInlineError(res.error.message);
      notify({
        variant: "error",
        title: "Resident verification failed",
        description: res.error.message,
      });
      return;
    }
    notify({
      variant: "success",
      title: `Verified resident (${res.data.residentReference ?? "Linked"})`,
      description: "Reserved resident profile linked cleanly to booking.",
    });
    onUpdated(res.data);
  };

  const handleDocumentDecision = async (
    docType: OnboardingDocumentType,
    status: OnboardingDocumentReviewStatus,
  ) => {
    setInlineError(null);
    setBusyAction(`doc_${docType}`);
    const res = await residentService.updateOnboardingDocument({
      propertyId,
      bookingId: item.bookingId,
      documentType: docType,
      status,
      reviewNote: docNotes[docType],
    });
    setBusyAction(null);
    if (!res.success) {
      setInlineError(res.error.message);
      notify({
        variant: "error",
        title: "Could not update document status",
        description: res.error.message,
      });
      return;
    }
    notify({
      variant: status === "REJECTED" ? "default" : "success",
      title: `Document updated (${status})`,
      description: "Document checklist state persisted cleanly.",
    });
    onUpdated(res.data);
  };

  const handleVerifyAllocation = async () => {
    setInlineError(null);
    setBusyAction("allocation");
    const res = await residentService.verifyOnboardingRoomAllocation({
      propertyId,
      bookingId: item.bookingId,
    });
    setBusyAction(null);
    if (!res.success) {
      setInlineError(res.error.message);
      notify({
        variant: "error",
        title: "Room allocation verification failed",
        description: res.error.message,
      });
      return;
    }
    notify({
      variant: "success",
      title: "Room & bed allocation verified",
      description: `${res.data.assignedRoomNo ?? "Room"} allocation confirmed cleanly.`,
    });
    onUpdated(res.data);
  };

  const handleVerifyPayment = async () => {
    setInlineError(null);
    setBusyAction("payment");
    const res = await residentService.verifyOnboardingPayment({
      propertyId,
      bookingId: item.bookingId,
      reviewed: true,
    });
    setBusyAction(null);
    if (!res.success) {
      setInlineError(res.error.message);
      notify({
        variant: "error",
        title: "Payment review blocked",
        description: res.error.message,
      });
      return;
    }
    notify({
      variant: "success",
      title: "Payment & deposit review confirmed",
      description: "Read-only financial verification recorded cleanly.",
    });
    onUpdated(res.data);
  };

  const handleSaveChecklist = async () => {
    setInlineError(null);
    setBusyAction("save_checklist");
    const res = await residentService.saveOnboardingCheckInChecklist({
      propertyId,
      bookingId: item.bookingId,
      checklist,
      actualCheckInDate,
      internalOwnerNote,
    });
    setBusyAction(null);
    if (!res.success) {
      setInlineError(res.error.message);
      notify({
        variant: "error",
        title: "Could not save checklist",
        description: res.error.message,
      });
      return;
    }
    notify({
      variant: "success",
      title: "Check-in checklist saved",
      description: `${res.data.checklistCompletedCount}/${res.data.checklistTotalCount} checks persisted.`,
    });
    onUpdated(res.data);
  };

  const handleOpenConfirmCheckIn = () => {
    setInlineError(null);
    if (!item.checkInEligible) {
      setInlineError(
        item.eligibilityBlockers[0] ??
          "Complete resident info, mandatory documents, allocation verification, and payment review before check-in.",
      );
      return;
    }
    if (!allChecklistChecked) {
      setInlineError(
        `Complete all ${CHECKIN_CHECKLIST_ITEMS.length} mandatory check-in checklist items before confirming check-in.`,
      );
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmCheckIn = async () => {
    setInlineError(null);
    setBusyAction("checkin");
    if (!idempotencyRef.current) {
      idempotencyRef.current = `ci_${item.bookingId}_${crypto.randomUUID()}`;
    }
    const res = await residentService.completeOnboardingCheckIn({
      propertyId,
      bookingId: item.bookingId,
      checklist,
      actualCheckInDate,
      internalOwnerNote,
      idempotencyKey: idempotencyRef.current,
    });
    setBusyAction(null);
    if (!res.success) {
      setInlineError(res.error.message);
      setConfirmOpen(false);
      notify({
        variant: "error",
        title: "Check-in could not be completed",
        description: res.error.message,
      });
      return;
    }

    notify({
      variant: "success",
      title: `${res.data.residentName} checked in successfully`,
      description: `${res.data.residentReference ?? "Resident"} is now ACTIVE and bed occupancy is synchronized.`,
    });
    onUpdated(null);
  };

  return (
    <Dialog open={Boolean(item)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-primary">
              {item.bookingReference}
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              {item.onboardingReference}
            </span>
            <StatusBadge status={item.overallStatus} />
            <StatusBadge status={item.bookingStatus} />
          </div>
          <DialogTitle>Resident Onboarding &amp; Check-In Verification</DialogTitle>
          <DialogDescription>
            {item.residentName} · {item.propertyName} · {item.roomCategoryName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* 7-Stage Progress Tracker */}
          <div className="rounded-[16px] border border-border bg-muted/20 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
              <span>
                Onboarding Progress ({item.stages.completedStagesCount}/
                {item.stages.totalStagesCount} stages verified)
              </span>
              {item.checkInEligible ? (
                <Badge variant="lime">Ready for check-in confirmation</Badge>
              ) : isCheckedIn ? (
                <Badge variant="lime">Checked In</Badge>
              ) : (
                <Badge variant="neutral">In progress</Badge>
              )}
            </div>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {stageRows.map((sr) => (
                <div
                  key={sr.label}
                  className="flex items-center gap-2 rounded-[10px] border border-border bg-card px-2.5 py-2 text-xs"
                >
                  {sr.done ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  )}
                  <span
                    className={
                      sr.done
                        ? "font-semibold text-foreground"
                        : "text-muted-foreground"
                    }
                  >
                    {sr.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Blockers Alert */}
          {item.eligibilityBlockers.length > 0 && !isCheckedIn && (
            <div className="rounded-[14px] border border-amber-300 bg-amber-50/75 p-3.5 text-xs text-amber-900">
              <p className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                Active Check-In Requirements &amp; Blockers
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {item.eligibilityBlockers.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Stage 1 & 2: Booking & Resident Info Verification */}
          <div className="space-y-3 rounded-[16px] border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
                <UserCheck className="h-4 w-4 text-primary" />
                Booking &amp; Resident Information Verification
              </p>
              <StatusBadge
                status={item.stages.residentInfoVerified ? "VERIFIED" : "PENDING"}
              />
            </div>

            <div className="grid gap-2.5 rounded-[12px] border border-border bg-muted/20 p-3 text-xs sm:grid-cols-4">
              <div>
                <p className="text-muted-foreground">Booking Reference</p>
                <p className="font-semibold text-foreground">{item.bookingReference}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Resident Record</p>
                <p className="font-semibold text-foreground">
                  {item.residentReference ?? "Not linked yet"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Planned Check-In</p>
                <p className="font-semibold text-foreground">
                  {formatDateLabel(item.plannedCheckInDate)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Occupancy Mode</p>
                <p className="font-semibold text-foreground">
                  {item.occupancyMode === "EXCLUSIVE_ROOM"
                    ? "Exclusive Room"
                    : "Per Bed"}{" "}
                  · {item.sharingLabel}
                </p>
              </div>
            </div>

            <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label
                  htmlFor="onb-res-name"
                  className="font-semibold text-foreground"
                >
                  Resident Full Name
                </label>
                <Input
                  id="onb-res-name"
                  value={resName}
                  disabled={isReadOnly || busyAction !== null}
                  onChange={(e) => setResName(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <label
                  htmlFor="onb-res-phone"
                  className="font-semibold text-foreground"
                >
                  Resident Mobile
                </label>
                <Input
                  id="onb-res-phone"
                  value={resPhone}
                  disabled={isReadOnly || busyAction !== null}
                  onChange={(e) => setResPhone(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <label
                  htmlFor="onb-res-email"
                  className="font-semibold text-foreground"
                >
                  Resident Email (Optional)
                </label>
                <Input
                  id="onb-res-email"
                  value={resEmail}
                  disabled={isReadOnly || busyAction !== null}
                  onChange={(e) => setResEmail(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <label
                  htmlFor="onb-em-name"
                  className="font-semibold text-foreground"
                >
                  Emergency Contact Name
                </label>
                <Input
                  id="onb-em-name"
                  value={emName}
                  placeholder="Parent / Guardian full name"
                  disabled={isReadOnly || busyAction !== null}
                  onChange={(e) => setEmName(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <label
                  htmlFor="onb-em-phone"
                  className="font-semibold text-foreground"
                >
                  Emergency Contact Mobile
                </label>
                <Input
                  id="onb-em-phone"
                  value={emPhone}
                  placeholder="10-digit mobile number"
                  disabled={isReadOnly || busyAction !== null}
                  onChange={(e) => setEmPhone(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <label
                  htmlFor="onb-em-relation"
                  className="font-semibold text-foreground"
                >
                  Relation (Optional)
                </label>
                <Input
                  id="onb-em-relation"
                  value={emRelation}
                  placeholder="e.g. Father / Mother"
                  disabled={isReadOnly || busyAction !== null}
                  onChange={(e) => setEmRelation(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>

            {!isReadOnly && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant={item.stages.residentInfoVerified ? "outline" : "primary"}
                  disabled={busyAction !== null}
                  onClick={() => void handleVerifyResident()}
                >
                  {busyAction === "resident" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <UserCheck className="h-3.5 w-3.5" />
                  )}
                  {item.residentId
                    ? "Update & Verify Resident Info"
                    : "Verify & Create RESERVED Resident"}
                </Button>
              </div>
            )}
          </div>

          {/* Stage 3: Document Verification */}
          <div className="space-y-3 rounded-[16px] border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
                <FileCheck2 className="h-4 w-4 text-primary" />
                Document Verification Checklist
              </p>
              <StatusBadge status={item.documentSummaryStatus} />
            </div>

            <p className="text-[11px] text-muted-foreground">
              Verification tracks Owner administrative inspection status only (No file
              uploads or raw document numbers stored in mock runtime). Mandatory items must
              be Verified before check-in.
            </p>

            <div className="space-y-2.5">
              {item.documents.map((doc) => (
                <div
                  key={doc.type}
                  className="space-y-2 rounded-[12px] border border-border bg-muted/20 p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">{doc.label}</span>
                      <Badge variant={doc.isMandatory ? "lilac" : "neutral"}>
                        {doc.isMandatory ? "Mandatory" : "Optional"}
                      </Badge>
                    </div>
                    <StatusBadge status={doc.status} />
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Input
                      id={`doc-note-${doc.type}`}
                      placeholder="Review note (required when rejecting)..."
                      value={docNotes[doc.type] ?? ""}
                      disabled={isReadOnly || busyAction !== null}
                      onChange={(e) =>
                        setDocNotes((prev) => ({
                          ...prev,
                          [doc.type]: e.target.value,
                        }))
                      }
                      className="h-8 bg-card text-xs sm:flex-1"
                    />
                    {!isReadOnly && (
                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant={doc.status === "SUBMITTED" ? "secondary" : "outline"}
                          disabled={busyAction !== null}
                          onClick={() =>
                            void handleDocumentDecision(doc.type, "SUBMITTED")
                          }
                        >
                          Submitted
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={doc.status === "VERIFIED" ? "primary" : "outline"}
                          disabled={busyAction !== null}
                          onClick={() =>
                            void handleDocumentDecision(doc.type, "VERIFIED")
                          }
                        >
                          Verify
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={
                            doc.status === "REJECTED" ? "destructive" : "outline"
                          }
                          disabled={busyAction !== null}
                          onClick={() =>
                            void handleDocumentDecision(doc.type, "REJECTED")
                          }
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Stage 4: Room & Bed Allocation Verification */}
          <div className="space-y-3 rounded-[16px] border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
                <BedDouble className="h-4 w-4 text-primary" />
                Room &amp; Bed Allocation Verification
              </p>
              <StatusBadge
                status={
                  item.stages.roomAllocationVerified
                    ? "VERIFIED"
                    : item.roomAllocationValid
                      ? "PENDING"
                      : "BLOCKED"
                }
              />
            </div>

            <div className="grid gap-3 rounded-[12px] border border-border bg-muted/20 p-3 text-xs sm:grid-cols-3">
              <div>
                <p className="text-muted-foreground">Assigned Room &amp; Bed</p>
                <p className="mt-0.5 font-semibold text-foreground">
                  {item.assignedRoomNo ?? "Not assigned"}
                  {item.assignedBedLabel ? ` · ${item.assignedBedLabel}` : ""}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Live Bed Inventory State</p>
                <div className="mt-0.5">
                  <StatusBadge status={item.bedCurrentState} />
                </div>
              </div>
              <div>
                <p className="text-muted-foreground">Allocation Integrity</p>
                <p className="mt-0.5 font-semibold text-foreground">
                  {item.roomAllocationValid
                    ? "Valid reserved allocation"
                    : "Allocation blocked"}
                </p>
              </div>
            </div>

            {item.roomAllocationIssue && (
              <div className="flex items-start gap-2 rounded-[12px] border border-red-300 bg-red-50/75 px-3 py-2 text-xs text-red-900">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{item.roomAllocationIssue}</span>
              </div>
            )}

            {!isReadOnly && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant={item.stages.roomAllocationVerified ? "outline" : "primary"}
                  disabled={busyAction !== null || !item.roomAllocationValid}
                  onClick={() => void handleVerifyAllocation()}
                >
                  {busyAction === "allocation" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )}
                  Verify Room &amp; Bed Allocation
                </Button>
              </div>
            )}
          </div>

          {/* Stage 5: Payment & Deposit Verification */}
          <div className="space-y-3 rounded-[16px] border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
                <IndianRupee className="h-4 w-4 text-primary" />
                Read-Only Payment &amp; Deposit Verification
              </p>
              <StatusBadge status={item.paymentReviewStatus} />
            </div>

            <div className="grid gap-2.5 rounded-[12px] border border-border bg-muted/20 p-3 text-xs sm:grid-cols-3">
              <div>
                <p className="text-muted-foreground">Booking Total Payable</p>
                <p className="staynest-money mt-0.5 font-bold text-foreground">
                  {formatMoney(item.paymentSummary.totalPayable)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Monthly Rent / Security Deposit</p>
                <p className="staynest-money mt-0.5 font-bold text-foreground">
                  {formatMoney(item.paymentSummary.monthlyRent)} /{" "}
                  {formatMoney(item.paymentSummary.securityDeposit)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Recorded Payments</p>
                <p className="staynest-money mt-0.5 font-bold text-foreground">
                  {formatMoney(item.paymentSummary.recordedPaymentsTotal)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Refunds Recorded</p>
                <p className="staynest-money mt-0.5 font-bold text-foreground">
                  {formatMoney(item.paymentSummary.recordedRefundsTotal)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Outstanding Balance</p>
                <p className="staynest-money mt-0.5 font-bold text-primary">
                  {formatMoney(item.paymentSummary.outstandingAmount)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Booking Payment Status</p>
                <div className="mt-0.5">
                  <StatusBadge status={item.paymentSummary.paymentStatus} />
                </div>
              </div>
            </div>

            {item.paymentSummary.requiresManualReview && (
              <div className="rounded-[12px] border border-amber-300 bg-amber-50/75 px-3 py-2 text-xs text-amber-900">
                {item.paymentSummary.financialWarnings[0]}
              </div>
            )}

            <div className="rounded-[12px] border border-primary/20 bg-[#EEECFF]/55 px-3 py-2 text-[11px] text-[#282277]">
              {item.paymentSummary.separationDisclaimer}
            </div>

            {!isReadOnly && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant={item.stages.paymentReviewed ? "outline" : "primary"}
                  disabled={
                    busyAction !== null || item.paymentSummary.requiresManualReview
                  }
                  onClick={() => void handleVerifyPayment()}
                >
                  {busyAction === "payment" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <IndianRupee className="h-3.5 w-3.5" />
                  )}
                  Mark Payment &amp; Deposit Reviewed
                </Button>
              </div>
            )}
          </div>

          {/* Stage 6 & 7: Mandatory Check-In Checklist & Actual Check-In Date */}
          <div className="space-y-3 rounded-[16px] border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
                <ClipboardCheck className="h-4 w-4 text-primary" />
                Check-In Checklist ({completedChecklistCount}/
                {CHECKIN_CHECKLIST_ITEMS.length})
              </p>
              <div className="w-44">
                <label
                  htmlFor="onb-actual-checkin-date"
                  className="block text-[11px] text-muted-foreground"
                >
                  Actual Check-In Date
                </label>
                <Input
                  id="onb-actual-checkin-date"
                  type="date"
                  value={actualCheckInDate}
                  disabled={isReadOnly || busyAction !== null}
                  onChange={(e) => setActualCheckInDate(e.target.value)}
                  className="mt-0.5 h-8 text-xs"
                />
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {CHECKIN_CHECKLIST_ITEMS.map((ci) => (
                <label
                  key={ci.key}
                  htmlFor={ci.id}
                  className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border border-border bg-muted/20 px-3 py-2.5 text-xs"
                >
                  <Checkbox
                    id={ci.id}
                    checked={Boolean(checklist[ci.key])}
                    disabled={isReadOnly || busyAction !== null}
                    onCheckedChange={(checked) => {
                      setInlineError(null);
                      setChecklist((prev) => ({
                        ...prev,
                        [ci.key]: checked === true,
                      }));
                    }}
                  />
                  <span className="font-medium text-foreground">{ci.label}</span>
                </label>
              ))}
            </div>

            <div>
              <label
                htmlFor="onb-internal-note"
                className="text-xs font-semibold text-foreground"
              >
                Internal Owner Audit Note (Private — Never Shown in Resident Portal)
              </label>
              <Textarea
                id="onb-internal-note"
                rows={2}
                value={internalOwnerNote}
                disabled={isReadOnly || busyAction !== null}
                onChange={(e) => setInternalOwnerNote(e.target.value)}
                placeholder="Key handover reference, arrival orientation notes..."
                className="mt-1"
              />
            </div>
          </div>

          {isCheckedIn && (
            <div className="rounded-[14px] border border-emerald-300 bg-emerald-50/75 p-3.5 text-xs text-emerald-900">
              <p className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Check-In Completed — Active Resident Stay Synchronized
              </p>
              <p className="mt-1">
                Actual Check-In Date:{" "}
                <strong>
                  {item.actualCheckInDate
                    ? formatDateLabel(item.actualCheckInDate)
                    : "Recorded"}
                </strong>
                {item.checkInCompletedBy ? ` · Confirmed by ${item.checkInCompletedBy}` : ""}
              </p>
              {item.internalOwnerNote && (
                <p className="mt-1">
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

          {confirmOpen && !isReadOnly && (
            <div className="space-y-3 rounded-[14px] border border-primary/35 bg-[#EEECFF]/75 p-3.5 text-xs">
              <p className="font-bold text-[#282277]">
                Confirm Atomic Resident Check-In ({item.bookingReference})
              </p>
              <p className="text-[#5B6074]">
                Confirming will activate <strong>{item.residentName}</strong> (
                <strong>{item.residentReference}</strong>) to <strong>ACTIVE</strong> on{" "}
                <strong>{formatDateLabel(actualCheckInDate)}</strong>, set{" "}
                <strong>
                  {item.assignedRoomNo}
                  {item.assignedBedLabel ? ` · ${item.assignedBedLabel}` : ""}
                </strong>{" "}
                to <strong>Occupied</strong>, update <strong>{item.bookingReference}</strong>{" "}
                to <strong>CHECKED_IN</strong>, and unlock Resident Portal stay access.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  disabled={busyAction !== null}
                  onClick={() => void handleConfirmCheckIn()}
                >
                  {busyAction === "checkin" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CalendarCheck className="h-3.5 w-3.5" />
                  )}
                  Confirm Check-In
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busyAction !== null}
                  onClick={() => setConfirmOpen(false)}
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
            disabled={busyAction !== null}
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          {!isReadOnly && !confirmOpen && (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={busyAction !== null}
                onClick={() => void handleSaveChecklist()}
              >
                {busyAction === "save_checklist" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Checklist
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={
                  busyAction !== null || !item.checkInEligible || !allChecklistChecked
                }
                onClick={handleOpenConfirmCheckIn}
              >
                <CheckCircle2 className="h-4 w-4" />
                Check In Resident
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
