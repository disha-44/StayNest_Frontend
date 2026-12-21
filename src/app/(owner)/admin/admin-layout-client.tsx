"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PortalShell } from "@/components/layout/portal-shell";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { Button } from "@/components/ui/button";
import { filterNavByPermissions, OWNER_NAV_ITEMS } from "@/lib/config/navigation";
import {
  authService,
  portalOverviewService,
  propertyService,
} from "@/mock/services/portal-services";
import type {
  PropertySummaryDto,
  UserSessionDto,
  WorkspaceNotificationDto,
} from "@/types/entities";
import { OwnerProvider } from "./owner-context";

function buildSelectedPropertyStorageKey(session: UserSessionDto): string {
  return `staynest_owner_selected_property_${session.orgId}_${session.userId}`;
}

export function OwnerLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [session, setSession] = React.useState<UserSessionDto | null>(null);
  const [properties, setProperties] = React.useState<PropertySummaryDto[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = React.useState<string>("");
  const [notifications, setNotifications] = React.useState<WorkspaceNotificationDto[]>([]);
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [hasBaseAdminAccess, setHasBaseAdminAccess] = React.useState(false);
  const [isInitializing, setIsInitializing] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    async function init() {
      const routeSessionRes = await authService.getDemoSession("owner", {
        pathname: pathname ?? "/admin",
      });

      if (!active) return;

      if (!routeSessionRes.success) {
        const baseSessionRes = await authService.getDemoSession("owner");
        if (!active) return;

        if (!baseSessionRes.success) {
          setHasBaseAdminAccess(false);
          setSession(null);
          setProperties([]);
          setSelectedPropertyId("");
          setNotifications([]);
          setAuthError(routeSessionRes.error.message);
          setIsInitializing(false);
          return;
        }

        // User is authorized for /admin workspace (e.g. PROPERTY_MANAGER) but lacks permission for this specific route
        setHasBaseAdminAccess(true);
        setSession(baseSessionRes.data);
        setAuthError(routeSessionRes.error.message);
        const propRes = await propertyService.listProperties();
        if (!active) return;
        if (propRes.success) {
          setProperties(propRes.data);
          setSelectedPropertyId(
            (prev) =>
              (prev && propRes.data.some((p) => p.id === prev) ? prev : undefined) ??
              baseSessionRes.data.activePropertyId ??
              propRes.data[0]?.id ??
              "",
          );
        }
        setIsInitializing(false);
        return;
      }

      setHasBaseAdminAccess(true);
      setAuthError(null);
      setSession(routeSessionRes.data);
      const propRes = await propertyService.listProperties();
      if (!active) return;

      let resolvedPropertyId = routeSessionRes.data.activePropertyId;

      if (propRes.success) {
        setProperties(propRes.data);
        try {
          const saved = window.sessionStorage.getItem(
            buildSelectedPropertyStorageKey(routeSessionRes.data),
          );
          if (saved && propRes.data.some((p) => p.id === saved)) {
            resolvedPropertyId = saved;
          }
        } catch {
          // Ignore storage access errors in restricted environments
        }
        if (
          (!resolvedPropertyId || !propRes.data.some((p) => p.id === resolvedPropertyId)) &&
          propRes.data[0]
        ) {
          resolvedPropertyId = propRes.data[0].id;
        }
      }
      setSelectedPropertyId(resolvedPropertyId);
      setIsInitializing(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, [pathname]);

  const handlePropertyChange = React.useCallback(
    (propertyId: string) => {
      setSelectedPropertyId(propertyId);
      if (!session) return;
      try {
        window.sessionStorage.setItem(
          buildSelectedPropertyStorageKey(session),
          propertyId,
        );
      } catch {
        // Ignore storage access errors in restricted environments
      }
    },
    [session],
  );

  const activePropertyId = selectedPropertyId || session?.activePropertyId || "";

  React.useEffect(() => {
    if (!session || !activePropertyId) return;
    if (properties.length > 0 && !properties.some((p) => p.id === activePropertyId)) {
      return;
    }
    let active = true;
    void portalOverviewService.getOwnerDashboard(activePropertyId).then((res) => {
      if (active && res.success) {
        setNotifications(res.data.notifications);
      }
    });
    return () => {
      active = false;
    };
  }, [session, properties, activePropertyId]);

  const navItems = session
    ? filterNavByPermissions(OWNER_NAV_ITEMS, session.permissions, session.role)
    : OWNER_NAV_ITEMS;

  return (
    <OwnerProvider
      value={{
        session,
        properties,
        selectedPropertyId: activePropertyId,
        setSelectedPropertyId: handlePropertyChange,
      }}
    >
      <PortalShell
        portalLabel={
          session?.orgName ? `Owner / Admin · ${session.orgName}` : "Owner / Admin ERP"
        }
        navItems={navItems}
        session={session}
        properties={properties}
        selectedPropertyId={activePropertyId}
        onPropertyChange={handlePropertyChange}
        notifications={notifications}
        footerNote="Phase 03 Foundation · Mock API Mode"
      >
        {isInitializing ? (
          <div className="grid gap-4 md:grid-cols-2">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : authError || !session ? (
          <div className="space-y-4">
            <ErrorState
              message={
                authError ??
                "Active organization administration demo session is required."
              }
            />
            <div className="flex flex-wrap gap-3">
              {hasBaseAdminAccess && pathname !== "/admin" ? (
                <Button variant="outline" asChild>
                  <Link href="/admin">Back to Owner Overview</Link>
                </Button>
              ) : null}
              <Button asChild>
                <Link href="/login">Sign in with Demo Account</Link>
              </Button>
            </div>
          </div>
        ) : (
          children
        )}
      </PortalShell>
    </OwnerProvider>
  );
}
