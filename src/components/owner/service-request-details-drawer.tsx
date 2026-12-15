"use client";

import * as React from "react";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  MessageSquarePlus,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  Wrench,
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDateLabel } from "@/lib/utils/format";
import {
  getAllowedServiceRequestTransitions,
  isServiceRequestAssignable,
  SERVICE_REQUEST_PRIORITIES,
  serviceRequestService,
  type OwnerServiceRequestDto,
  type ServiceRequestPriority,
  type ServiceRequestStaffOptionDto,
  type ServiceRequestStatus,
} from "@/modules/services";

export interface ServiceRequestDetailsDrawerProps {
  request: OwnerServiceRequestDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eligibleStaffOptions: ServiceRequestStaffOptionDto[];
  onUpdated: (updated: OwnerServiceRequestDto, actionLabel: string) => void;
}

const TRANSITION_LABELS: Record<
  ServiceRequestStatus,
  { label: string; variant: "primary" | "outline" | "destructive" }
> = {
  NEW: { label: "Mark New", variant: "outline" },
  ASSIGNED: { label: "Move to Assigned", variant: "outline" },
  IN_PROGRESS: { label: "Start Work", variant: "primary" },
  ON_HOLD: { label: "Put On Hold", variant: "outline" },
  RESOLVED: { label: "Mark Resolved", variant: "primary" },
  CLOSED: { label: "Close Request", variant: "outline" },
  CANCELLED: { label: "Cancel Request", variant: "destructive" },
};

function DrawerBody({
  request,
  eligibleStaffOptions,
  onUpdated,
}: {
  request: OwnerServiceRequestDto;
  eligibleStaffOptions: ServiceRequestStaffOptionDto[];
  onUpdated: (updated: OwnerServiceRequestDto, actionLabel: string) => void;
}) {
  const [selectedStaffId, setSelectedStaffId] = React.useState<string>(
    request.assignedStaffId ?? "",
  );
  const [assignNote, setAssignNote] = React.useState("");
  const [selectedPriority, setSelectedPriority] =
    React.useState<ServiceRequestPriority>(request.priority);
  const [workNote, setWorkNote] = React.useState("");

  const [pendingTargetStatus, setPendingTargetStatus] =
    React.useState<ServiceRequestStatus | null>(null);
  const [modalNotes, setModalNotes] = React.useState("");
  const [modalError, setModalError] = React.useState<string | null>(null);

  const [actionError, setActionError] = React.useState<string | null>(null);
  const [isMutating, setIsMutating] = React.useState(false);

  const allowedTransitions = getAllowedServiceRequestTransitions(
    request.status,
  );
  const canAssign = isServiceRequestAssignable(request.status);
  const isTerminal =
    request.status === "CLOSED" || request.status === "CANCELLED";

  const handleAssignStaff = async () => {
    if (isMutating || !selectedStaffId) return;
    setIsMutating(true);
    setActionError(null);
    try {
      const res = await serviceRequestService.assignStaff({
        propertyId: request.propertyId,
        requestId: request.id,
        staffId: selectedStaffId,
        note: assignNote.trim() || undefined,
      });
      if (!res.success) {
        setActionError(res.error.message);
        return;
      }
      if (res.data) {
        setAssignNote("");
        onUpdated(
          res.data,
          request.assignedStaffId ? "Staff reassigned" : "Staff assigned",
        );
      }
    } finally {
      setIsMutating(false);
    }
  };

  const handleUpdatePriority = async () => {
    if (isMutating || selectedPriority === request.priority) return;
    setIsMutating(true);
    setActionError(null);
    try {
      const res = await serviceRequestService.updatePriority({
        propertyId: request.propertyId,
        requestId: request.id,
        priority: selectedPriority,
      });
      if (!res.success) {
        setActionError(res.error.message);
        return;
      }
      if (res.data) {
        onUpdated(res.data, `Priority updated to ${selectedPriority}`);
      }
    } finally {
      setIsMutating(false);
    }
  };

  const handleAddWorkNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isMutating) return;
    if (!workNote.trim()) {
      setActionError("Enter a work progress note before adding.");
      return;
    }
    setIsMutating(true);
    setActionError(null);
    try {
      const res = await serviceRequestService.addWorkNote({
        propertyId: request.propertyId,
        requestId: request.id,
        noteText: workNote.trim(),
      });
      if (!res.success) {
        setActionError(res.error.message);
        return;
      }
      if (res.data) {
        setWorkNote("");
        onUpdated(res.data, "Work progress note added");
      }
    } finally {
      setIsMutating(false);
    }
  };

  const executeStatusTransition = async (
    targetStatus: ServiceRequestStatus,
    extra?: { resolutionNotes?: string; note?: string },
  ) => {
    if (isMutating) return;
    setIsMutating(true);
    setActionError(null);
    setModalError(null);
    try {
      const res = await serviceRequestService.transitionStatus({
        propertyId: request.propertyId,
        requestId: request.id,
        targetStatus,
        resolutionNotes: extra?.resolutionNotes,
        note: extra?.note,
      });
      if (!res.success) {
        if (pendingTargetStatus) {
          setModalError(res.error.message);
        } else {
          setActionError(res.error.message);
        }
        return;
      }
      if (res.data) {
        setPendingTargetStatus(null);
        setModalNotes("");
        onUpdated(res.data, `Status updated to ${targetStatus}`);
      }
    } finally {
      setIsMutating(false);
    }
  };

  const handleTransitionClick = (targetStatus: ServiceRequestStatus) => {
    if (
      targetStatus === "RESOLVED" ||
      targetStatus === "CLOSED" ||
      targetStatus === "CANCELLED" ||
      targetStatus === "ON_HOLD" ||
      (request.status === "RESOLVED" && targetStatus === "IN_PROGRESS")
    ) {
      setModalNotes("");
      setModalError(null);
      setPendingTargetStatus(targetStatus);
      return;
    }

    void executeStatusTransition(targetStatus);
  };

  const handleConfirmModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingTargetStatus) return;

    if (pendingTargetStatus === "RESOLVED") {
      if (!modalNotes.trim()) {
        setModalError(
          "Resolution notes are required before marking this request as Resolved.",
        );
        return;
      }
      void executeStatusTransition("RESOLVED", {
        resolutionNotes: modalNotes.trim(),
      });
      return;
    }

    void executeStatusTransition(pendingTargetStatus, {
      note: modalNotes.trim() || undefined,
    });
  };

  const getTransitionButtonLabel = (target: ServiceRequestStatus): string => {
    if (request.status === "ON_HOLD" && target === "IN_PROGRESS") {
      return "Resume Work";
    }
    if (request.status === "RESOLVED" && target === "IN_PROGRESS") {
      return "Reopen Request";
    }
    return TRANSITION_LABELS[target].label;
  };

  const timelineItems = [...request.activityLog].reverse();

  return (
    <div className="space-y-5 overflow-y-auto px-5 pb-8 pt-2 sm:px-6">
      {/* Status & metadata pills */}
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge
          status={request.status === "NEW" ? "NEW_REQUEST" : request.status}
        />
        <StatusBadge status={`PRIORITY_${request.priority}`} showDot={false} />
        <Badge variant="lilac">{request.categoryLabel}</Badge>
        {request.isOverdue ? (
          <Badge variant="danger">
            <AlertTriangle className="mr-1 h-3 w-3" />
            Overdue
          </Badge>
        ) : null}
        {request.isDemoMock ? <Badge variant="neutral">Demo record</Badge> : null}
      </div>

      {actionError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>{actionError}</p>
        </div>
      ) : null}

      {/* Issue overview */}
      <div className="space-y-3 rounded-2xl border border-[#E4E3EA] bg-[#F7F6F2] p-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6074]">
            Request Description
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[#191B32]">
            {request.description}
          </p>
        </div>

        <div className="grid gap-3 border-t border-[#E4E3EA] pt-3 text-xs sm:grid-cols-2">
          <div>
            <span className="text-[#5B6074]">Property: </span>
            <strong className="text-[#191B32]">
              {request.propertyName} ({request.propertyCode})
            </strong>
          </div>
          <div>
            <span className="text-[#5B6074]">Reported date: </span>
            <strong className="text-[#191B32]">
              {formatDateLabel(request.reportedDate)}
            </strong>
          </div>
          <div>
            <span className="text-[#5B6074]">Target resolution date: </span>
            <strong
              className={
                request.isOverdue ? "text-rose-700" : "text-[#191B32]"
              }
            >
              {request.targetResolutionDate
                ? formatDateLabel(request.targetResolutionDate)
                : "Not specified"}
            </strong>
          </div>
          <div>
            <span className="text-[#5B6074]">Last updated by: </span>
            <strong className="text-[#191B32]">{request.updatedBy}</strong>
          </div>
        </div>
      </div>

      {/* Linked resident, room, and staff (strictly privacy-safe) */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#E4E3EA] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5B6074]">
            <Building2 className="h-3.5 w-3.5 text-[#4138C2]" />
            Location & Resident
          </p>
          <dl className="mt-2.5 space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[#5B6074]">Room</dt>
              <dd className="font-semibold text-[#191B32]">
                {request.roomNo ?? "Common area / Property-wide"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#5B6074]">Resident</dt>
              <dd className="font-semibold text-[#191B32]">
                {request.residentName
                  ? `${request.residentName} (${request.residentReference})`
                  : "Property-level request"}
              </dd>
            </div>
          </dl>
          <p className="mt-2 text-[11px] text-[#5B6074]">
            Resident personal contacts remain hidden in maintenance workflows.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E3EA] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5B6074]">
            <UserCheck className="h-3.5 w-3.5 text-[#4138C2]" />
            Assigned Staff
          </p>
          {request.assignedStaffName ? (
            <div className="mt-2.5 space-y-1 text-xs">
              <p className="font-semibold text-[#191B32]">
                {request.assignedStaffName}
              </p>
              <p className="text-[#5B6074]">
                {request.assignedStaffReference}
                {request.assignedStaffRoleLabel
                  ? ` • ${request.assignedStaffRoleLabel}`
                  : ""}
              </p>
            </div>
          ) : (
            <p className="mt-2.5 text-xs text-[#5B6074]">
              Unassigned — assign an active property staff member below.
            </p>
          )}
        </div>
      </div>

      {/* Latest Resolution Notes (preserved even if reopened) */}
      {request.resolutionNotes ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-900">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
              Recorded Resolution Notes
            </p>
            {request.resolvedAtIso ? (
              <span className="text-[11px] text-emerald-800">
                {formatDateLabel(request.resolvedAtIso.slice(0, 10))}
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 text-sm text-emerald-950">
            {request.resolutionNotes}
          </p>
        </div>
      ) : null}

      {/* Staff Assignment / Reassignment */}
      <div className="space-y-3 rounded-2xl border border-[#E4E3EA] bg-white p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6074]">
            {request.assignedStaffId ? "Reassign Staff" : "Assign Staff"}
          </p>
          <span className="text-[11px] text-[#5B6074]">
            Active property staff only
          </span>
        </div>

        {canAssign ? (
          <div className="space-y-2.5">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select
                value={selectedStaffId}
                onValueChange={setSelectedStaffId}
                disabled={isMutating}
              >
                <SelectTrigger aria-label="Select active staff to assign">
                  <SelectValue placeholder="Choose active staff member..." />
                </SelectTrigger>
                <SelectContent>
                  {eligibleStaffOptions.map((stf) => (
                    <SelectItem key={stf.id} value={stf.id}>
                      {stf.fullName} — {stf.roleLabel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                disabled={
                  isMutating ||
                  !selectedStaffId ||
                  (selectedStaffId === request.assignedStaffId &&
                    request.status !== "NEW")
                }
                onClick={handleAssignStaff}
                className="shrink-0"
              >
                {request.assignedStaffId ? "Reassign Staff" : "Assign Staff"}
              </Button>
            </div>
            <Input
              value={assignNote}
              onChange={(e) => setAssignNote(e.target.value)}
              placeholder="Optional handover note for assigned staff..."
              disabled={isMutating}
            />
          </div>
        ) : (
          <p className="text-xs text-[#5B6074]">
            Staff assignment is locked because the request is currently{" "}
            <strong className="text-[#191B32]">{request.status}</strong>.
          </p>
        )}
      </div>

      {/* Priority & Lifecycle Transitions */}
      {!isTerminal ? (
        <div className="space-y-4 rounded-2xl border border-[#E4E3EA] bg-white p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6074]">
                Priority Level
              </p>
              <p className="text-[11px] text-[#5B6074]">
                Escalating priority records an entry in the timeline.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={selectedPriority}
                onValueChange={(val) =>
                  setSelectedPriority(val as ServiceRequestPriority)
                }
                disabled={isMutating}
              >
                <SelectTrigger
                  className="w-32"
                  aria-label="Update request priority"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SERVICE_REQUEST_PRIORITIES.map((p) => (
                    <SelectItem key={p.code} value={p.code}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isMutating || selectedPriority === request.priority}
                onClick={handleUpdatePriority}
              >
                Save Priority
              </Button>
            </div>
          </div>

          <div className="border-t border-[#E4E3EA] pt-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6074]">
              Workflow Transitions
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {allowedTransitions.map((target) => {
                const disabledForUnassigned =
                  target === "ASSIGNED" && !request.assignedStaffId;
                return (
                  <Button
                    key={target}
                    type="button"
                    size="sm"
                    variant={TRANSITION_LABELS[target].variant}
                    disabled={isMutating || disabledForUnassigned}
                    onClick={() => handleTransitionClick(target)}
                    title={
                      disabledForUnassigned
                        ? "Assign a staff member before moving to Assigned"
                        : undefined
                    }
                  >
                    {request.status === "RESOLVED" &&
                    target === "IN_PROGRESS" ? (
                      <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                    ) : (
                      <Wrench className="mr-1.5 h-3.5 w-3.5" />
                    )}
                    {getTransitionButtonLabel(target)}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-2xl border border-[#E4E3EA] bg-[#F7F6F2] p-4 text-xs text-[#5B6074]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#4138C2]" />
          <span>
            This service request is in a terminal state (
            <strong className="text-[#191B32]">{request.status}</strong>). All
            prior activity and notes remain preserved read-only.
          </span>
        </div>
      )}

      {/* Work Progress Notes (append-only) */}
      {!isTerminal ? (
        <form
          onSubmit={handleAddWorkNote}
          className="space-y-2.5 rounded-2xl border border-[#E4E3EA] bg-white p-4"
        >
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5B6074]">
            <MessageSquarePlus className="h-3.5 w-3.5 text-[#4138C2]" />
            Append Work Progress Note
          </p>
          <Textarea
            value={workNote}
            onChange={(e) => setWorkNote(e.target.value)}
            rows={2}
            placeholder="Record inspection findings, vendor arrival, or replacement details (append-only)..."
            disabled={isMutating}
          />
          <div className="flex justify-end">
            <Button type="submit" size="sm" variant="outline" disabled={isMutating}>
              {isMutating ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                "Add Work Note"
              )}
            </Button>
          </div>
        </form>
      ) : null}

      {/* Activity Timeline */}
      <div className="space-y-3 rounded-2xl border border-[#E4E3EA] bg-white p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5B6074]">
          <Clock className="h-3.5 w-3.5 text-[#4138C2]" />
          Activity History ({timelineItems.length})
        </p>

        <ol className="space-y-3">
          {timelineItems.map((entry) => (
            <li
              key={entry.id}
              className="rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#191B32]">
                  {entry.action}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#5B6074]">
                  <CalendarDays className="h-3 w-3" />
                  {formatDateLabel(entry.timestampIso.slice(0, 10))}
                </span>
              </div>
              {entry.noteText ? (
                <p className="mt-1.5 leading-relaxed text-[#191B32]">
                  {entry.noteText}
                </p>
              ) : null}
              <p className="mt-1.5 text-[11px] text-[#5B6074]">
                By {entry.actorLabel}
                {entry.assignedStaffName
                  ? ` • Staff: ${entry.assignedStaffName}`
                  : ""}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {/* Integration boundary notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs text-indigo-950">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4138C2]" />
        <p className="leading-relaxed">
          <strong>Integration boundaries:</strong> Inventory spare-parts stock
          deduction and resident-portal request submission are reserved for
          future backend integration. Transitioning this request does not
          modify room/bed occupancy, inventory stock balances, or finance
          records.
        </p>
      </div>

      {/* Confirmation Dialog for Resolve / Close / Cancel / Hold / Reopen */}
      <Dialog
        open={Boolean(pendingTargetStatus)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) {
            setPendingTargetStatus(null);
            setModalError(null);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pendingTargetStatus === "RESOLVED"
                ? "Resolve Service Request"
                : pendingTargetStatus === "CLOSED"
                  ? "Close Service Request"
                  : pendingTargetStatus === "CANCELLED"
                    ? "Cancel Service Request"
                    : pendingTargetStatus === "ON_HOLD"
                      ? "Put Request On Hold"
                      : "Reopen Service Request"}
            </DialogTitle>
            <DialogDescription>
              {pendingTargetStatus === "RESOLVED"
                ? `Provide required resolution notes before marking ${request.requestReference} as Resolved.`
                : pendingTargetStatus === "CLOSED"
                  ? `Closing ${request.requestReference} is permanent and prevents further status transitions or notes.`
                  : pendingTargetStatus === "CANCELLED"
                    ? `Cancelling ${request.requestReference} is permanent and removes it from unresolved backlog.`
                    : pendingTargetStatus === "ON_HOLD"
                      ? `Optionally document why ${request.requestReference} is waiting (e.g., vendor parts or resident access).`
                      : `Reopening ${request.requestReference} moves it back to In Progress while preserving prior resolution history.`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmModalSubmit} className="space-y-3">
            {modalError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <p>{modalError}</p>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label
                htmlFor="sr-transition-notes"
                className="block text-xs font-medium text-[#191B32]"
              >
                {pendingTargetStatus === "RESOLVED"
                  ? "Resolution notes (required)"
                  : "Reason / transition note (optional)"}
              </label>
              <Textarea
                id="sr-transition-notes"
                rows={3}
                value={modalNotes}
                onChange={(e) => setModalNotes(e.target.value)}
                placeholder={
                  pendingTargetStatus === "RESOLVED"
                    ? "Describe the repair/service completed and verification checks..."
                    : "Optional context for the audit timeline..."
                }
                disabled={isMutating}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPendingTargetStatus(null)}
                disabled={isMutating}
              >
                Back
              </Button>
              <Button
                type="submit"
                variant={
                  pendingTargetStatus === "CANCELLED"
                    ? "destructive"
                    : "primary"
                }
                disabled={isMutating}
              >
                {isMutating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : pendingTargetStatus === "RESOLVED" ? (
                  "Confirm Resolve"
                ) : pendingTargetStatus === "CLOSED" ? (
                  "Confirm Close"
                ) : pendingTargetStatus === "CANCELLED" ? (
                  "Confirm Cancel"
                ) : pendingTargetStatus === "ON_HOLD" ? (
                  "Confirm On Hold"
                ) : (
                  "Confirm Reopen"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ServiceRequestDetailsDrawer({
  request,
  open,
  onOpenChange,
  eligibleStaffOptions,
  onUpdated,
}: ServiceRequestDetailsDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>
            {request
              ? `${request.requestReference} — ${request.title}`
              : "Service Request Details"}
          </DrawerTitle>
          <DrawerDescription>
            Inspect request lifecycle, assign active staff, and log work progress notes.
          </DrawerDescription>
        </DrawerHeader>
        {request ? (
          <DrawerBody
            key={`${request.id}_${request.updatedAtIso}`}
            request={request}
            eligibleStaffOptions={eligibleStaffOptions}
            onUpdated={onUpdated}
          />
        ) : null}
      </DrawerContent>
    </Drawer>
  );
}
