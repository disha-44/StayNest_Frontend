"use client";

import * as React from "react";
import {
  AlertCircle,
  Briefcase,
  Building2,
  CalendarDays,
  Clock,
  Edit3,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import { formatDateLabel } from "@/lib/utils/format";
import {
  getAllowedStaffTransitions,
  staffService,
  type OwnerStaffMemberDto,
  type OwnerStaffStatus,
} from "@/modules/staff";

export interface StaffDetailsDrawerProps {
  staff: OwnerStaffMemberDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (staff: OwnerStaffMemberDto) => void;
  onUpdated: (staff: OwnerStaffMemberDto, actionLabel: string) => void;
}

const STATUS_ACTIONS: Record<
  OwnerStaffStatus,
  {
    buttonLabel: string;
    confirmTitle: string;
    confirmDescription: string;
    variant: "primary" | "outline" | "destructive";
  }
> = {
  ACTIVE: {
    buttonLabel: "Mark Active",
    confirmTitle: "Activate staff member",
    confirmDescription:
      "Marks this staff member Active and restores them to active property staffing counts.",
    variant: "primary",
  },
  ON_LEAVE: {
    buttonLabel: "Mark On Leave",
    confirmTitle: "Place staff member On Leave",
    confirmDescription:
      "Updates employment status to On Leave while keeping them assigned to the property.",
    variant: "outline",
  },
  INACTIVE: {
    buttonLabel: "Mark Inactive",
    confirmTitle: "Mark staff member Inactive",
    confirmDescription:
      "Marks this staff employment record Inactive while retaining historical identity details for audit records.",
    variant: "destructive",
  },
};

export function StaffDetailsDrawer({
  staff,
  open,
  onOpenChange,
  onEdit,
  onUpdated,
}: StaffDetailsDrawerProps) {
  const [confirmTarget, setConfirmTarget] =
    React.useState<OwnerStaffStatus | null>(null);
  const [actionNote, setActionNote] = React.useState("");
  const [transitionError, setTransitionError] = React.useState<string | null>(
    null,
  );
  const [isTransitioning, setIsTransitioning] = React.useState(false);

  const allowedTransitions = staff
    ? getAllowedStaffTransitions(staff.employmentStatus)
    : [];

  const handleConfirmTransition = async () => {
    if (!staff || !confirmTarget || isTransitioning) return;
    setTransitionError(null);
    setIsTransitioning(true);
    try {
      const response = await staffService.transitionStaffStatus({
        propertyId: staff.propertyId,
        staffId: staff.id,
        targetStatus: confirmTarget,
        note: actionNote.trim() || undefined,
        idempotencyKey: `stf_tr_${staff.id}_${confirmTarget}_${Date.now().toString(36)}`,
      });

      if (!response.success) {
        setTransitionError(
          response.error?.message ?? "Unable to update staff status right now.",
        );
        return;
      }

      if (!response.data) {
        setTransitionError("Unable to update staff status right now.");
        return;
      }

      const label =
        confirmTarget === "ACTIVE" && staff.employmentStatus === "ON_LEAVE"
          ? "Returned to Active"
          : STATUS_ACTIONS[confirmTarget].buttonLabel;
      setConfirmTarget(null);
      setActionNote("");
      onUpdated(response.data, label);
    } finally {
      setIsTransitioning(false);
    }
  };

  return (
    <>
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          {staff && (
            <div className="space-y-5">
              <DrawerHeader className="space-y-2 border-b border-border pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">
                      {staff.staffReference}
                    </span>
                    <StatusBadge status={staff.employmentStatus} />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onEdit(staff)}
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Button>
                </div>
                <DrawerTitle className="text-xl">{staff.fullName}</DrawerTitle>
                <DrawerDescription>
                  {staff.roleLabel} · {staff.jobTitle} · {staff.propertyName}
                </DrawerDescription>
              </DrawerHeader>

              {/* Contact Details */}
              <section className="rounded-[16px] border border-border bg-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <Phone className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Contact Details
                  </p>
                  <Badge variant="neutral">Owner/Staff only</Badge>
                </div>

                <dl className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="text-muted-foreground">Mobile number</dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-foreground">
                      <Phone className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      {staff.phone}
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="text-muted-foreground">Email address</dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 truncate font-semibold text-foreground">
                      <Mail className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      {staff.email ?? "Not provided"}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Assignment & Employment Timeline */}
              <section className="rounded-[16px] border border-border bg-card p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <Briefcase className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Role & Property Assignment
                </p>

                <dl className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="text-muted-foreground">Assigned property</dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-foreground">
                      <Building2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      {staff.propertyName}
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="text-muted-foreground">Role & title</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      {staff.roleLabel} · {staff.jobTitle}
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="flex items-center gap-1 text-muted-foreground">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      Joining date
                    </dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      {formatDateLabel(staff.joiningDate)}
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-muted/40 p-2.5">
                    <dt className="text-muted-foreground">Record timestamps</dt>
                    <dd className="mt-0.5 text-[11px] font-medium text-foreground">
                      Created {formatDateLabel(staff.createdAtIso)} · Updated{" "}
                      {formatDateLabel(staff.updatedAtIso)}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Responsibilities */}
              <section className="rounded-[16px] border border-border bg-card p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Responsibilities
                </p>
                <p className="mt-2 text-xs leading-relaxed text-foreground/85">
                  {staff.responsibilities ??
                    "No detailed responsibilities summary entered for this staff record."}
                </p>
              </section>

              {/* Status Management Actions */}
              <section className="rounded-[16px] border border-border bg-card p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <UserCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Employment Status Actions
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {allowedTransitions.map((target) => {
                    const cfg = STATUS_ACTIONS[target];
                    const label =
                      target === "ACTIVE" && staff.employmentStatus === "ON_LEAVE"
                        ? "Return to Active"
                        : target === "ACTIVE" && staff.employmentStatus === "INACTIVE"
                          ? "Re-activate Staff"
                          : cfg.buttonLabel;
                    return (
                      <Button
                        key={target}
                        type="button"
                        size="sm"
                        variant={cfg.variant}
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
              </section>

              {/* Activity History (Never fabricated for seeded records) */}
              <section className="rounded-[16px] border border-border bg-card p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Session Activity History ({staff.activityLog.length})
                </p>

                {staff.activityLog.length === 0 ? (
                  <p className="mt-2.5 text-xs text-muted-foreground">
                    No status updates or profile changes have been recorded in this
                    session yet.
                  </p>
                ) : (
                  <ol className="mt-3 space-y-3">
                    {[...staff.activityLog].reverse().map((entry) => (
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
                )}
              </section>
            </div>
          )}
        </DrawerContent>
      </Drawer>

      {/* Confirmation Dialog for Status Transition */}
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
                ? STATUS_ACTIONS[confirmTarget].confirmTitle
                : "Confirm status update"}
            </DialogTitle>
            <DialogDescription>
              {confirmTarget ? STATUS_ACTIONS[confirmTarget].confirmDescription : ""}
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
              htmlFor="staff-transition-note"
              className="text-xs font-semibold text-foreground"
            >
              Status note (optional)
            </label>
            <Textarea
              id="staff-transition-note"
              rows={2}
              value={actionNote}
              onChange={(e) => setActionNote(e.target.value)}
              placeholder="Optional note recorded in session activity history..."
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
                confirmTarget ? STATUS_ACTIONS[confirmTarget].variant : "primary"
              }
              disabled={isTransitioning}
              onClick={() => void handleConfirmTransition()}
            >
              {isTransitioning && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {confirmTarget ? STATUS_ACTIONS[confirmTarget].buttonLabel : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
