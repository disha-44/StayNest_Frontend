"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, MapPin } from "lucide-react";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { PortalShell } from "@/components/layout/portal-shell";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { RESIDENT_NAV_ITEMS } from "@/lib/config/navigation";
import { formatWholeMoney } from "@/lib/utils/format";
import {
  ResidentPortalProvider,
  useResidentPortal,
} from "@/app/(resident)/portal/resident-context";
import type { WorkspaceNotificationDto } from "@/types/entities";

function ResidentLayoutShell({ children }: { children: React.ReactNode }) {
  const { session, dashboard, isLoading, errorMessage, refreshResidentContext } =
    useResidentPortal();

  const headerSubtitle = React.useMemo(() => {
    if (!dashboard) return "Resident Self-Service Portal";
    const roomPart = dashboard.stay.assignedRoomNo
      ? `${dashboard.stay.assignedRoomNo}${dashboard.stay.assignedBedLabel ? ` · ${dashboard.stay.assignedBedLabel}` : ""}`
      : dashboard.stay.roomCategoryName;
    return `${dashboard.property.name} · ${roomPart}`;
  }, [dashboard]);

  const notifications = React.useMemo<WorkspaceNotificationDto[]>(() => {
    if (!dashboard) return [];
    const items: WorkspaceNotificationDto[] = [];

    if (dashboard.billing.outstandingAmount > 0) {
      items.push({
        id: "res_notif_due",
        title: "Payment balance summary",
        detail: `${formatWholeMoney(dashboard.billing.outstandingAmount)} linked booking balance remaining.`,
        severity: "warning",
        href: "/portal/payments",
        timestampLabel: "Payments",
        isDemo: true,
      });
    }

    if (dashboard.serviceRequests.openCount > 0) {
      items.push({
        id: "res_notif_sr",
        title: "Open service requests",
        detail: `${dashboard.serviceRequests.openCount} active request(s) under review.`,
        severity: "info",
        href: "/portal/service-requests",
        timestampLabel: "Requests",
        isDemo: true,
      });
    }

    if (dashboard.pendingMoveOutRequest) {
      items.push({
        id: "res_notif_mor",
        title: "Move-out notice pending review",
        detail: `Request ${dashboard.pendingMoveOutRequest.requestReference} awaiting owner confirmation.`,
        severity: "info",
        href: "/portal/stay",
        timestampLabel: "Stay",
        isDemo: true,
      });
    }

    return items;
  }, [dashboard]);

  const sidebarSummary = dashboard ? (
    <div className="rounded-[14px] border border-white/15 bg-white/10 p-3 text-white">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{dashboard.resident.fullName}</p>
          <p className="truncate text-[11px] font-mono text-white/75">
            {dashboard.resident.residentReference}
          </p>
        </div>
        <StatusBadge status={dashboard.resident.residentStatus} showDot={false} />
      </div>
      <div className="mt-2.5 space-y-1 border-t border-white/15 pt-2 text-[11px] text-white/85">
        <p className="flex items-center gap-1.5 truncate font-semibold text-brand-lime">
          <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{dashboard.property.name}</span>
        </p>
        <p className="flex items-center gap-1.5 truncate text-white/80">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {dashboard.stay.assignedRoomNo
              ? `${dashboard.stay.assignedRoomNo}${dashboard.stay.assignedBedLabel ? ` · ${dashboard.stay.assignedBedLabel}` : ""}`
              : `${dashboard.stay.roomCategoryName} (Allocation pending)`}
          </span>
        </p>
      </div>
    </div>
  ) : undefined;

  return (
    <PortalShell
      portalLabel="Resident Portal"
      navItems={RESIDENT_NAV_ITEMS}
      session={session}
      notifications={notifications}
      headerSubtitle={headerSubtitle}
      sidebarSummary={sidebarSummary}
      footerNote="Resident Session · Demo Mode"
    >
      {isLoading && !session && !errorMessage ? (
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : !session || errorMessage ? (
        <div className="space-y-4">
          <ErrorState
            message={
              errorMessage ??
              "Active resident demo session is required. Sign in via /login to continue."
            }
            onRetry={() => void refreshResidentContext()}
          />
          <div>
            <Button asChild>
              <Link href="/login">Sign in with Demo Account</Link>
            </Button>
          </div>
        </div>
      ) : (
        children
      )}
    </PortalShell>
  );
}

export function ResidentLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ResidentPortalProvider>
      <ResidentLayoutShell>{children}</ResidentLayoutShell>
    </ResidentPortalProvider>
  );
}
