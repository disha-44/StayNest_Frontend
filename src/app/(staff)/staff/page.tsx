"use client";

import * as React from "react";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { useToast } from "@/components/feedback/toast";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { portalOverviewService } from "@/mock/services/portal-services";
import type { StaffPortalSummaryDto } from "@/types/entities";

export default function StaffPortalPage() {
  const { notify } = useToast();
  const [summary, setSummary] = React.useState<StaffPortalSummaryDto | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const [refreshTick, setRefreshTick] = React.useState(0);

  const retryLoad = React.useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshTick((t) => t + 1);
  }, []);

  React.useEffect(() => {
    let active = true;

    async function fetchSummary() {
      const res = await portalOverviewService.getStaffSummary();
      if (!active) return;

      if (!res.success) {
        setErrorMessage(res.error.message);
        setIsLoading(false);
        return;
      }

      setErrorMessage(null);
      setSummary(res.data);
      setIsLoading(false);
    }

    void fetchSummary();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  if (errorMessage) {
    return <ErrorState message={errorMessage} onRetry={retryLoad} />;
  }

  if (isLoading || !summary) {
    return (
      <div className="grid gap-5 md:grid-cols-2">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  const progressPct =
    summary.totalTasks > 0
      ? Math.round((summary.completedTasks / summary.totalTasks) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          Staff / {summary.propertyName}
        </p>
        <h1 className="mt-1.5 text-2xl font-extrabold text-foreground sm:text-3xl">
          Good morning, {summary.staffName.split(" ")[0]}.
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {summary.roleLabel} · {summary.shiftLabel}
        </p>
      </div>

      {/* Shift Progress Hero */}
      <section className="staynest-hero p-6 sm:p-7">
        <span className="text-[11px] font-bold uppercase tracking-[0.13em] text-brand-lime">
          SHIFT PROGRESS
        </span>
        <h2 className="mt-2 staynest-money text-3xl font-extrabold text-white sm:text-4xl">
          {summary.completedTasks} / {summary.totalTasks} tasks completed
        </h2>
        <p className="mt-1.5 text-sm text-white/80">
          Checklist-based verification ensures rooms and common areas stay guest-ready.
        </p>

        <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-brand-lime transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-6">
          <Button variant="lime" size="sm" asChild>
            <a href="#assignments">
              View today&apos;s assignments
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </section>

      {/* Today's Assignments */}
      <section id="assignments" className="space-y-3">
        <h2 className="text-xl font-bold text-foreground">Assigned tasks</h2>
        {summary.assignments.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No operational tasks are currently assigned to your role for{" "}
              {summary.propertyName}.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {summary.assignments.map((task) => {
              const pct =
                task.checklistTotal > 0
                  ? Math.round((task.checklistDone / task.checklistTotal) * 100)
                  : 0;
              return (
                <Card key={task.id}>
                  <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        {task.taskType} · {task.dueTime}
                      </p>
                      <CardTitle className="mt-1.5">{task.title}</CardTitle>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {task.locationLabel}
                      </p>
                    </div>
                    <StatusBadge status={task.status} />
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Checklist progress</span>
                        <span className="staynest-money font-semibold text-foreground">
                          {task.checklistDone}/{task.checklistTotal}
                        </span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {task.status === "COMPLETED" ? (
                      <div className="flex items-center gap-2 text-xs font-semibold text-success">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Verified complete
                      </div>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        onClick={() =>
                          notify({
                            title: "Task workflow queued for Phase 07",
                            description: `${task.title} checklist UI will connect in operations phase.`,
                          })
                        }
                      >
                        <Clock className="h-4 w-4" aria-hidden="true" />
                        Open checklist
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
