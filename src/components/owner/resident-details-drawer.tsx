"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  BedDouble,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  IndianRupee,
  Loader2,
  Phone,
  ShieldAlert,
  User,
  UserCheck,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { FormField } from "@/components/forms/form-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatDateLabel, formatMoney } from "@/lib/utils/format";
import { getTodayIsoDate } from "@/lib/validations/public-search";
import {
  getAllowedResidentTransitions,
  residentMoveOutNoticeSchema,
  type ResidentMoveOutNoticeValues,
} from "@/lib/validations/resident";
import {
  residentService,
  type OwnerResidentDto,
  type OwnerResidentStatus,
} from "@/modules/residents";

export interface ResidentDetailsDrawerProps {
  resident: OwnerResidentDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (resident: OwnerResidentDto) => void;
  onUpdated: (resident: OwnerResidentDto, actionLabel: string) => void;
}

const TRANSITION_LABELS: Record<
  OwnerResidentStatus,
  {
    buttonLabel: string;
    confirmTitle: string;
    variant: "primary" | "outline" | "destructive";
  }
> = {
  RESERVED: {
    buttonLabel: "Mark reserved",
    confirmTitle: "Mark resident reserved",
    variant: "outline",
  },
  ACTIVE: {
    buttonLabel: "Activate / Withdraw notice",
    confirmTitle: "Return stay to Active",
    variant: "primary",
  },
  NOTICE_PERIOD: {
    buttonLabel: "Record move-out notice",
    confirmTitle: "Record move-out notice",
    variant: "outline",
  },
  MOVED_OUT: {
    buttonLabel: "Complete move-out / Check-out",
    confirmTitle: "Complete resident move-out",
    variant: "primary",
  },
  CANCELLED: {
    buttonLabel: "Cancel pre-arrival",
    confirmTitle: "Cancel pre-arrival resident",
    variant: "destructive",
  },
  INACTIVE: {
    buttonLabel: "Archive as Inactive",
    confirmTitle: "Archive resident record",
    variant: "outline",
  },
};

export function ResidentDetailsDrawer({
  resident,
  open,
  onOpenChange,
  onEdit,
  onUpdated,
}: ResidentDetailsDrawerProps) {
  const [noticeOpen, setNoticeOpen] = React.useState(false);
  const [confirmTarget, setConfirmTarget] =
    React.useState<OwnerResidentStatus | null>(null);
  const [actionNote, setActionNote] = React.useState("");
  const [transitionError, setTransitionError] = React.useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = React.useState(false);

  const allowedTransitions = resident
    ? getAllowedResidentTransitions(resident.residentStatus)
    : [];

  const handleConfirmTransition = async () => {
    if (!resident || !confirmTarget || isTransitioning) return;
    setTransitionError(null);
    setIsTransitioning(true);
    try {
      const response = await residentService.transitionResidentStatus({
        propertyId: resident.propertyId,
        residentId: resident.id,
        targetStatus: confirmTarget,
        note: actionNote.trim() || undefined,
        idempotencyKey: `res_tr_${resident.id}_${confirmTarget}_${Date.now().toString(36)}`,
      });
      if (!response.success) {
        setTransitionError(
          response.error?.message ?? "Unable to update resident status right now.",
        );
        return;
      }
      if (!response.data) {
        setTransitionError("Unable to update resident status right now.");
        return;
      }
      const label = TRANSITION_LABELS[confirmTarget].buttonLabel;
      setConfirmTarget(null);
      setActionNote("");
      onUpdated(response.data, label);
    } finally {
      setIsTransitioning(false);
    }
  };

  const getTransitionDescription = (target: OwnerResidentStatus): string => {
    if (!resident) return "";
    if (target === "MOVED_OUT") {
      if (resident.sourceBookingId) {
        return `Completes stay check-out through the Bookings workflow (${resident.sourceBookingReference}), marks the booking Checked Out, marks this resident Moved Out, and releases the assigned bed back to Available.`;
      }
      return "Marks this manual resident as Moved Out, records today as the actual move-out date, and safely releases any manually assigned bed back to Available.";
    }
    if (target === "ACTIVE" && resident.residentStatus === "NOTICE_PERIOD") {
      return "Withdraws the active move-out notice and restores the resident status to Active.";
    }
    if (target === "ACTIVE" && resident.residentStatus === "RESERVED") {
      return "Marks this manual pre-arrival resident Active and marks their assigned bed as Occupied in Room Inventory.";
    }
    if (target === "CANCELLED") {
      return "Cancels this pre-arrival manual resident record and releases any held bed allocation.";
    }
    if (target === "INACTIVE") {
      return "Retains this historical resident record cleanly as Inactive for audit reference.";
    }
    return "Confirm resident status transition.";
  };

  return (
    <>
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          {resident && (
            <div className="space-y-5">
              <DrawerHeader className="space-y-2 border-b border-border pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">
                      {resident.residentReference}
                    </span>
                    <StatusBadge status={resident.residentStatus} />
                    <Badge
                      variant={resident.origin === "BOOKING" ? "lilac" : "neutral"}
                    >
                      {resident.origin === "BOOKING"
                        ? "Booking-linked"
                        : "Manual entry"}
                    </Badge>
                  </div>
                  {resident.residentStatus !== "INACTIVE" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onEdit(resident)}
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit profile
                    </Button>
                  )}
                </div>
                <DrawerTitle className="text-xl">{resident.fullName}</DrawerTitle>
                <DrawerDescription>
                  {resident.roomCategoryName} · {resident.sharingLabel}
                  {resident.assignedRoomNo
                    ? ` · ${resident.assignedRoomNo}${resident.assignedBedLabel ? ` (${resident.assignedBedLabel})` : ""}`
                    : " · Room allocation pending"}
                </DrawerDescription>
              </DrawerHeader>

              {/* Notice Period Banner */}
              {resident.residentStatus === "NOTICE_PERIOD" && (
                <section className="rounded-[16px] border border-amber-300 bg-amber-50/80 p-4 text-xs text-amber-950">
                  <div className="flex items-start gap-2">
                    <CalendarClock
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <p className="font-bold">Move-out notice active</p>
                      <p>
                        Notice logged{" "}
                        <strong>
                          {resident.noticeDate
                            ? formatDateLabel(resident.noticeDate)
                            : "recently"}
                        </strong>{" "}
                        for planned move-out on{" "}
                        <strong>
                          {resident.expectedMoveOutDate
                            ? formatDateLabel(resident.expectedMoveOutDate)
                            : "TBD"}
                        </strong>
                        .
                      </p>
                      {resident.noticeReason && (
                        <p className="text-amber-900">
                          Reason: {resident.noticeReason}
                        </p>
                      )}
                      <p className="text-[11px] font-medium text-amber-800">
                        The assigned bed stays Occupied until final check-out is
                        completed.
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* Profile & Emergency Contact */}
              <section className="rounded-[16px] border border-border bg-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <User className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Profile & Emergency Contact
                  </p>
                  <Badge variant="neutral">Owner/Staff only</Badge>
                </div>

                <dl className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="text-muted-foreground">Mobile number</dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-foreground">
                      <Phone className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      {resident.phone}
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="text-muted-foreground">Email</dt>
                    <dd className="mt-0.5 truncate font-semibold text-foreground">
                      {resident.email ?? "Not provided"}
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="text-muted-foreground">Date of birth</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      {resident.dateOfBirth
                        ? formatDateLabel(resident.dateOfBirth)
                        : "Not provided"}
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="text-muted-foreground">Permanent address</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      {resident.permanentAddress ?? "Not provided"}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 rounded-[12px] border border-border bg-muted/25 p-3 text-xs">
                  <p className="font-bold text-foreground">Emergency contact</p>
                  <p className="mt-1 text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {resident.emergencyContact.name}
                    </span>
                    {resident.emergencyContact.relation
                      ? ` (${resident.emergencyContact.relation})`
                      : ""}{" "}
                    · {resident.emergencyContact.phone}
                  </p>
                </div>
              </section>

              {/* Stay & Allocation Details */}
              <section className="rounded-[16px] border border-border bg-card p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <Building2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Stay & Bed Allocation
                </p>

                <dl className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="text-muted-foreground">Property & category</dt>
                    <dd className="mt-1 font-semibold text-foreground">
                      {resident.propertyName} · {resident.roomCategoryName}
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="flex items-center gap-1 text-muted-foreground">
                      <BedDouble className="h-3.5 w-3.5" aria-hidden="true" />
                      Assigned room / bed
                    </dt>
                    <dd className="mt-1 font-semibold text-foreground">
                      {resident.assignedRoomNo
                        ? `${resident.assignedRoomNo}${resident.assignedBedLabel ? ` · ${resident.assignedBedLabel}` : ""}`
                        : "Unassigned"}
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="flex items-center gap-1 text-muted-foreground">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      Move-in date
                    </dt>
                    <dd className="mt-1 font-semibold text-foreground">
                      {formatDateLabel(resident.moveInDate)}
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="text-muted-foreground">
                      {resident.actualMoveOutDate
                        ? "Actual move-out date"
                        : "Expected move-out"}
                    </dt>
                    <dd className="mt-1 font-semibold text-foreground">
                      {resident.actualMoveOutDate
                        ? formatDateLabel(resident.actualMoveOutDate)
                        : resident.expectedMoveOutDate
                          ? formatDateLabel(resident.expectedMoveOutDate)
                          : "Open-ended"}
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="flex items-center gap-1 text-muted-foreground">
                      <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
                      Monthly rent
                    </dt>
                    <dd className="mt-1 font-semibold text-foreground">
                      {formatMoney(resident.monthlyRent)} / month
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="text-muted-foreground">Security deposit</dt>
                    <dd className="mt-1 font-semibold text-foreground">
                      {resident.securityDeposit !== undefined
                        ? formatMoney(resident.securityDeposit)
                        : "Not recorded"}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Linked Booking vs Manual Distinction */}
              <section className="rounded-[16px] border border-border bg-card p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <UserCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Booking Relationship
                </p>
                {resident.origin === "BOOKING" && resident.sourceBookingReference ? (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">
                        Linked Booking:{" "}
                        <span className="font-mono text-primary">
                          {resident.sourceBookingReference}
                        </span>
                      </p>
                      {resident.sourceInquiryReference && (
                        <p className="text-muted-foreground">
                          Origin Inquiry: {resident.sourceInquiryReference}
                        </p>
                      )}
                      <p className="text-[11px] text-muted-foreground">
                        Booking status and resident status remain tracked
                        independently.
                      </p>
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link href="/admin/bookings">
                        Open Bookings
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Manual entry without a booking reference. No synthetic booking
                    reference was generated.
                  </p>
                )}
              </section>

              {/* Lifecycle Actions */}
              <section className="rounded-[16px] border border-border bg-card p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Resident Lifecycle Actions
                </p>

                {resident.residentStatus === "RESERVED" &&
                resident.origin === "BOOKING" ? (
                  <div className="mt-3 space-y-2.5">
                    <div className="flex items-start gap-2 rounded-[12px] bg-[#EEECFF]/65 p-3 text-xs text-foreground">
                      <ShieldAlert
                        className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <p>
                        This resident was onboarded from confirmed booking{" "}
                        <strong>{resident.sourceBookingReference}</strong>. Complete
                        guest check-in in Bookings to mark the stay Active and occupy
                        their room bed.
                      </p>
                    </div>
                    <Button asChild size="sm" variant="primary">
                      <Link href="/admin/bookings">
                        Go to Bookings Check-In
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                ) : allowedTransitions.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {allowedTransitions.map((target) => {
                      if (target === "NOTICE_PERIOD") {
                        return (
                          <Button
                            key={target}
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setNoticeOpen(true)}
                          >
                            <CalendarClock
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Record move-out notice
                          </Button>
                        );
                      }

                      const label =
                        target === "ACTIVE" && resident.residentStatus === "RESERVED"
                          ? "Check in resident (Mark Active)"
                          : TRANSITION_LABELS[target].buttonLabel;

                      return (
                        <Button
                          key={target}
                          type="button"
                          size="sm"
                          variant={TRANSITION_LABELS[target].variant}
                          onClick={() => {
                            setTransitionError(null);
                            setActionNote("");
                            setConfirmTarget(target);
                          }}
                        >
                          {label}
                        </Button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Archived historical state — no further transitions available.
                  </p>
                )}
              </section>

              {/* Notes & Activity History */}
              {resident.notes && (
                <section className="rounded-[16px] border border-border bg-card p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Owner Notes
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-foreground/85">
                    {resident.notes}
                  </p>
                </section>
              )}

              <section className="rounded-[16px] border border-border bg-card p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Resident Activity History ({resident.activityLog.length})
                </p>
                <ol className="mt-3 space-y-3">
                  {[...resident.activityLog].reverse().map((entry) => (
                    <li
                      key={entry.id}
                      className="border-l-2 border-primary/30 pl-3 text-xs"
                    >
                      <p className="font-semibold text-foreground">{entry.action}</p>
                      <p className="text-muted-foreground">
                        {entry.actorLabel} · {formatDateLabel(entry.timestampIso)}
                      </p>
                      {entry.note && (
                        <p className="mt-0.5 text-foreground/80">{entry.note}</p>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          )}
        </DrawerContent>
      </Drawer>

      {/* Move-Out Notice Dialog */}
      {resident && (
        <RecordMoveOutNoticeDialog
          resident={resident}
          open={noticeOpen}
          onOpenChange={setNoticeOpen}
          onRecorded={(updated) => {
            setNoticeOpen(false);
            onUpdated(updated, "Move-out notice recorded");
          }}
        />
      )}

      {/* Confirm Lifecycle Transition Dialog */}
      <Dialog
        open={confirmTarget !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isTransitioning) {
            setConfirmTarget(null);
            setTransitionError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {confirmTarget
                ? confirmTarget === "ACTIVE" && resident?.residentStatus === "RESERVED"
                  ? "Check in manual resident"
                  : TRANSITION_LABELS[confirmTarget].confirmTitle
                : "Confirm update"}
            </DialogTitle>
            <DialogDescription>
              {confirmTarget ? getTransitionDescription(confirmTarget) : ""}
            </DialogDescription>
          </DialogHeader>

          {transitionError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[12px] border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{transitionError}</p>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              id="resident-transition-note"
              className="text-xs font-semibold text-foreground"
            >
              Audit note (optional)
            </label>
            <Textarea
              id="resident-transition-note"
              rows={2}
              value={actionNote}
              onChange={(e) => setActionNote(e.target.value)}
              placeholder="Optional note recorded in resident history..."
              disabled={isTransitioning}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isTransitioning}
              onClick={() => setConfirmTarget(null)}
            >
              Back
            </Button>
            <Button
              type="button"
              variant={
                confirmTarget ? TRANSITION_LABELS[confirmTarget].variant : "primary"
              }
              disabled={isTransitioning}
              onClick={() => void handleConfirmTransition()}
            >
              {isTransitioning && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {confirmTarget
                ? confirmTarget === "ACTIVE" && resident?.residentStatus === "RESERVED"
                  ? "Check in resident"
                  : TRANSITION_LABELS[confirmTarget].buttonLabel
                : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function RecordMoveOutNoticeDialog({
  resident,
  open,
  onOpenChange,
  onRecorded,
}: {
  resident: OwnerResidentDto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRecorded: (resident: OwnerResidentDto) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record move-out notice</DialogTitle>
          <DialogDescription>
            Log a planned move-out date for <strong>{resident.fullName}</strong>.
            The assigned bed stays Occupied until final check-out completes.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <RecordMoveOutNoticeBody
            key={`notice_${resident.id}`}
            resident={resident}
            onCancel={() => onOpenChange(false)}
            onRecorded={onRecorded}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RecordMoveOutNoticeBody({
  resident,
  onCancel,
  onRecorded,
}: {
  resident: OwnerResidentDto;
  onCancel: () => void;
  onRecorded: (resident: OwnerResidentDto) => void;
}) {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [attemptKey, setAttemptKey] = React.useState(
    () => `notice_${resident.id}_${Date.now().toString(36)}`,
  );

  const form = useForm<ResidentMoveOutNoticeValues>({
    resolver: zodResolver(residentMoveOutNoticeSchema) as never,
    defaultValues: {
      expectedMoveOutDate: resident.expectedMoveOutDate ?? "",
      noticeDate: getTodayIsoDate(),
      noticeReason: resident.noticeReason ?? "",
      simulateFailure: false,
    },
    mode: "onBlur",
  });

  const onSubmit = async (values: ResidentMoveOutNoticeValues) => {
    if (isSaving) return;
    setSubmitError(null);
    setIsSaving(true);
    try {
      const response = await residentService.recordMoveOutNotice({
        propertyId: resident.propertyId,
        residentId: resident.id,
        expectedMoveOutDate: values.expectedMoveOutDate,
        noticeDate: values.noticeDate || undefined,
        noticeReason: values.noticeReason || undefined,
        simulateFailure: values.simulateFailure,
        idempotencyKey: attemptKey,
      });

      if (!response.success) {
        setAttemptKey(`notice_${resident.id}_${Date.now().toString(36)}`);
        if (response.error?.fieldErrors) {
          for (const [field, messages] of Object.entries(response.error.fieldErrors)) {
            const firstMsg = messages?.[0];
            if (firstMsg) {
              form.setError(field as keyof ResidentMoveOutNoticeValues, {
                message: firstMsg,
              });
            }
          }
        }
        setSubmitError(
          response.error?.message ?? "Unable to save move-out notice right now.",
        );
        return;
      }
      if (!response.data) {
        setSubmitError("Unable to save move-out notice right now.");
        return;
      }

      onRecorded(response.data);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[12px] border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{submitError}</p>
        </div>
      )}

      <FormField
        label="Planned move-out date"
        id="notice-moveout-date"
        required
        error={form.formState.errors.expectedMoveOutDate?.message}
      >
        <Input
          id="notice-moveout-date"
          type="date"
          {...form.register("expectedMoveOutDate")}
        />
      </FormField>

      <FormField
        label="Notice received date"
        id="notice-date"
        error={form.formState.errors.noticeDate?.message}
      >
        <Input id="notice-date" type="date" {...form.register("noticeDate")} />
      </FormField>

      <FormField
        label="Reason / handover note"
        id="notice-reason"
        error={form.formState.errors.noticeReason?.message}
      >
        <Textarea
          id="notice-reason"
          rows={2}
          placeholder="Optional relocation, course completion, or key handover note..."
          {...form.register("noticeReason")}
        />
      </FormField>

      <Controller
        control={form.control}
        name="simulateFailure"
        render={({ field }) => (
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <Checkbox
              checked={Boolean(field.value)}
              onCheckedChange={(checked) => field.onChange(checked === true)}
            />
            <span>Simulate save error (verify entered notice values remain)</span>
          </label>
        )}
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Save move-out notice
        </Button>
      </DialogFooter>
    </form>
  );
}
