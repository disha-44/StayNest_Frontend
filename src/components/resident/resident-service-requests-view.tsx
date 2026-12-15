"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Clock,
  Loader2,
  MessageSquarePlus,
  Plus,
  ShieldCheck,
  Wrench,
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
  residentPortalService,
  residentServiceFollowUpSchema,
  residentServiceRequestFormSchema,
  type ResidentServiceFollowUpFormValues,
  type ResidentServiceRequestDto,
  type ResidentServiceRequestFormValues,
  type ResidentServiceRequestsWorkspaceDto,
} from "@/modules/residents";

export function ResidentServiceRequestsView() {
  const searchParams = useSearchParams();
  const { refreshResidentContext } = useResidentPortal();
  const { notify } = useToast();

  const [workspace, setWorkspace] =
    React.useState<ResidentServiceRequestsWorkspaceDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);

  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");
  const [createOpen, setCreateOpen] = React.useState(
    () => searchParams.get("new") === "1",
  );
  const [selectedRequest, setSelectedRequest] =
    React.useState<ResidentServiceRequestDto | null>(null);

  const loadWorkspace = React.useCallback(async () => {
    const res = await residentPortalService.getServiceRequestsWorkspace();
    if (!res.success) {
      setErrorMessage(res.error.message);
      setRequestId(res.requestId);
      setIsLoading(false);
      return;
    }
    setErrorMessage(null);
    setWorkspace(res.data);
    setRequestId(res.requestId);
    setIsLoading(false);
  }, []);

  React.useEffect(() => {
    let active = true;
    async function init() {
      const res = await residentPortalService.getServiceRequestsWorkspace();
      if (!active) return;
      if (!res.success) {
        setErrorMessage(res.error.message);
        setRequestId(res.requestId);
        setIsLoading(false);
        return;
      }
      setErrorMessage(null);
      setWorkspace(res.data);
      setRequestId(res.requestId);
      setIsLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  if (isLoading && !workspace) {
    return (
      <div className="space-y-4">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (errorMessage || !workspace) {
    return (
      <ErrorState
        message={errorMessage ?? "Unable to load your service requests."}
        requestId={requestId}
        onRetry={() => void loadWorkspace()}
      />
    );
  }

  const filteredRequests = workspace.requests.filter((req) => {
    if (statusFilter === "OPEN") {
      return (
        req.status === "NEW" ||
        req.status === "ASSIGNED" ||
        req.status === "IN_PROGRESS" ||
        req.status === "ON_HOLD"
      );
    }
    if (statusFilter === "RESOLVED") {
      return req.status === "RESOLVED" || req.status === "CLOSED";
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Support &amp; Maintenance · {workspace.residentReference}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Service Requests
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track existing requests or raise a new issue for {workspace.propertyName}
            {workspace.assignedRoomNo ? ` (${workspace.assignedRoomNo})` : ""}.
          </p>
        </div>

        {workspace.canSubmitOperationalRequests && (
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            New Service Request
          </Button>
        )}
      </div>

      {!workspace.canSubmitOperationalRequests && (
        <div className="flex items-start gap-2.5 rounded-[14px] border border-border bg-muted/45 p-3.5 text-xs text-muted-foreground">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            Your stay status is currently <strong className="text-foreground">{workspace.residentStatus}</strong>. Historical service requests remain visible read-only, and new operational requests are disabled.
          </span>
        </div>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "ALL", label: `All (${workspace.requests.length})` },
          {
            key: "OPEN",
            label: `Active (${workspace.requests.filter((r) => r.status !== "RESOLVED" && r.status !== "CLOSED" && r.status !== "CANCELLED").length})`,
          },
          {
            key: "RESOLVED",
            label: `Resolved (${workspace.requests.filter((r) => r.status === "RESOLVED" || r.status === "CLOSED").length})`,
          },
        ].map((pill) => (
          <Button
            key={pill.key}
            size="sm"
            variant={statusFilter === pill.key ? "primary" : "outline"}
            onClick={() => setStatusFilter(pill.key)}
          >
            {pill.label}
          </Button>
        ))}
      </div>

      {filteredRequests.length === 0 ? (
        <EmptyState
          icon={<Wrench className="h-6 w-6 text-primary" />}
          title="No service requests matching this view"
          description="Submit a maintenance, plumbing, electrical, cleaning, or Wi-Fi ticket anytime and our property team will respond."
          action={
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              Raise a Service Request
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredRequests.map((req) => (
            <Card key={req.id}>
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">
                      {req.requestReference}
                    </span>
                    <StatusBadge status={req.status} />
                    <StatusBadge status={`PRIORITY_${req.priority}`} showDot={false} />
                    <Badge variant="neutral">{req.categoryLabel}</Badge>
                  </div>
                  <h3 className="text-base font-bold text-foreground">{req.title}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-2">{req.description}</p>
                  <p className="text-xs text-muted-foreground">
                    Reported {formatDateLabel(req.reportedDate)}
                    {req.roomNo ? ` · ${req.roomNo}` : ""} · {req.createdBy}
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 self-start sm:self-center"
                  onClick={() => setSelectedRequest(req)}
                >
                  View Timeline
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {createOpen && (
        <CreateResidentServiceRequestDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          workspace={workspace}
          onCreated={async (created) => {
            notify({
              variant: "success",
              title: "Service request submitted",
              description: `Reference ${created.requestReference} has been sent to the ${workspace.propertyName} team.`,
            });
            await Promise.all([loadWorkspace(), refreshResidentContext()]);
          }}
        />
      )}

      {selectedRequest && (
        <ResidentServiceRequestDetailDialog
          open={Boolean(selectedRequest)}
          onOpenChange={(open) => !open && setSelectedRequest(null)}
          request={selectedRequest}
          onUpdated={async (updated) => {
            setSelectedRequest(updated);
            await Promise.all([loadWorkspace(), refreshResidentContext()]);
          }}
        />
      )}
    </div>
  );
}

function CreateResidentServiceRequestDialog({
  open,
  onOpenChange,
  workspace,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspace: ResidentServiceRequestsWorkspaceDto;
  onCreated: (created: ResidentServiceRequestDto) => Promise<void>;
}) {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [idempotencyKey] = React.useState(
    () => `sr_res_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  );

  const form = useForm<ResidentServiceRequestFormValues>({
    resolver: zodResolver(residentServiceRequestFormSchema),
    defaultValues: {
      title: "",
      categoryCode: workspace.categoryOptions[0]?.code ?? "PLUMBING",
      priority: "MEDIUM",
      description: "",
    },
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    const res = await residentPortalService.createServiceRequest({
      title: values.title,
      categoryCode: values.categoryCode,
      priority: values.priority,
      description: values.description,
      idempotencyKey,
    });

    setIsSubmitting(false);

    if (!res.success) {
      setSubmitError(res.error.message);
      if (res.error.fieldErrors) {
        Object.entries(res.error.fieldErrors).forEach(([k, msgs]) => {
          if (msgs[0]) {
            form.setError(k as keyof ResidentServiceRequestFormValues, {
              message: msgs[0],
            });
          }
        });
      }
      return;
    }

    onOpenChange(false);
    await onCreated(res.data);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Raise a Service Request</DialogTitle>
          <DialogDescription>
            Submitted under your verified resident profile for {workspace.propertyName}
            {workspace.assignedRoomNo ? ` (${workspace.assignedRoomNo})` : ""}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-2 rounded-[12px] border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
            <span>
              Bound automatically to {workspace.residentReference} · Staff assignment &amp; triage are handled by the property desk.
            </span>
          </div>

          <FormField
            id="res-sr-title"
            label="Issue Summary"
            required
            error={form.formState.errors.title?.message}
          >
            <Input
              id="res-sr-title"
              placeholder="e.g. Balcony latch or bathroom tap needs repair"
              {...form.register("title")}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="res-sr-category"
              label="Category"
              required
              error={form.formState.errors.categoryCode?.message}
            >
              <Controller
                name="categoryCode"
                control={form.control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="res-sr-category">
                      <SelectValue placeholder="Choose category" />
                    </SelectTrigger>
                    <SelectContent>
                      {workspace.categoryOptions.map((cat) => (
                        <SelectItem key={cat.code} value={cat.code}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              id="res-sr-priority"
              label="Urgency"
              required
              error={form.formState.errors.priority?.message}
            >
              <Controller
                name="priority"
                control={form.control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="res-sr-priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {workspace.allowedPriorities.map((p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          </div>

          <FormField
            id="res-sr-desc"
            label="Detailed Description"
            required
            error={form.formState.errors.description?.message}
          >
            <Textarea
              id="res-sr-desc"
              rows={3}
              placeholder="Describe exact location inside your room/corridor and convenient hours for inspection."
              {...form.register("description")}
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
              Submit Request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ResidentServiceRequestDetailDialog({
  open,
  onOpenChange,
  request,
  onUpdated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: ResidentServiceRequestDto;
  onUpdated: (updated: ResidentServiceRequestDto) => Promise<void>;
}) {
  const { notify } = useToast();
  const [followUpError, setFollowUpError] = React.useState<string | null>(null);
  const [isPosting, setIsPosting] = React.useState(false);

  const canFollowUp =
    request.status !== "CLOSED" && request.status !== "CANCELLED";

  const form = useForm<ResidentServiceFollowUpFormValues>({
    resolver: zodResolver(residentServiceFollowUpSchema),
    defaultValues: {
      noteText: "",
    },
  });

  const handlePostNote = form.handleSubmit(async (values) => {
    if (isPosting) return;
    setIsPosting(true);
    setFollowUpError(null);

    const res = await residentPortalService.addServiceRequestFollowUp({
      requestId: request.id,
      noteText: values.noteText,
    });

    setIsPosting(false);

    if (!res.success) {
      setFollowUpError(res.error.message);
      return;
    }

    form.reset({ noteText: "" });
    notify({
      variant: "success",
      title: "Follow-up added",
      description: `Update posted to ${res.data.requestReference}.`,
    });
    await onUpdated(res.data);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-primary">
              {request.requestReference}
            </span>
            <StatusBadge status={request.status} />
            <StatusBadge status={`PRIORITY_${request.priority}`} showDot={false} />
          </div>
          <DialogTitle>{request.title}</DialogTitle>
          <DialogDescription>
            {request.categoryLabel} · Reported {formatDateLabel(request.reportedDate)}
            {request.roomNo ? ` · ${request.roomNo}` : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-[14px] border border-border bg-muted/25 p-3.5 text-sm text-foreground">
            {request.description}
          </div>

          {request.resolutionNotes && (
            <div className="rounded-[14px] border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950">
              <p className="font-bold">Resolution Summary</p>
              <p className="mt-1">{request.resolutionNotes}</p>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Request Activity Timeline
            </p>
            <div className="space-y-2">
              {request.activityLog.map((act) => (
                <div
                  key={act.id}
                  className="rounded-[12px] border border-border bg-card p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{act.action}</span>
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {formatDateLabel(act.timestampIso)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-muted-foreground">{act.actorLabel}</p>
                  {act.noteText && <p className="mt-1.5 text-foreground">{act.noteText}</p>}
                </div>
              ))}
            </div>
          </div>

          {canFollowUp ? (
            <form onSubmit={handlePostNote} className="space-y-3 border-t border-border pt-3">
              <FormField
                id="res-sr-followup"
                label="Add Resident Follow-Up Information"
                error={form.formState.errors.noteText?.message}
              >
                <Textarea
                  id="res-sr-followup"
                  rows={2}
                  placeholder="Share room access hours or an update on this issue..."
                  {...form.register("noteText")}
                />
              </FormField>

              {followUpError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-[12px] border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{followUpError}</span>
                </div>
              )}

              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={isPosting}>
                  {isPosting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                  )}
                  Post Follow-Up
                </Button>
              </div>
            </form>
          ) : (
            <p className="text-xs text-muted-foreground border-t border-border pt-3">
              This ticket is closed. Raise a new service request if the issue recurs.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
