"use client";

import * as React from "react";
import { PortalShell } from "@/components/layout/portal-shell";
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

const SELECTED_PROPERTY_STORAGE_KEY = "staynest_owner_selected_property";

export function OwnerLayoutClient({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<UserSessionDto | null>(null);
  const [properties, setProperties] = React.useState<PropertySummaryDto[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = React.useState<string>("");
  const [notifications, setNotifications] = React.useState<WorkspaceNotificationDto[]>([]);

  React.useEffect(() => {
    let active = true;
    async function init() {
      const [sessionRes, propRes] = await Promise.all([
        authService.getDemoSession("owner"),
        propertyService.listProperties(),
      ]);

      if (!active) return;

      let resolvedPropertyId = "";
      if (sessionRes.success) {
        setSession(sessionRes.data);
        resolvedPropertyId = sessionRes.data.activePropertyId;
      }
      if (propRes.success) {
        setProperties(propRes.data);
        try {
          const saved = window.sessionStorage.getItem(SELECTED_PROPERTY_STORAGE_KEY);
          if (saved && propRes.data.some((p) => p.id === saved)) {
            resolvedPropertyId = saved;
          }
        } catch {
          // Ignore storage access errors in restricted environments
        }
        if (!resolvedPropertyId && propRes.data[0]) {
          resolvedPropertyId = propRes.data[0].id;
        }
      }
      setSelectedPropertyId(resolvedPropertyId);
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  const handlePropertyChange = React.useCallback((propertyId: string) => {
    setSelectedPropertyId(propertyId);
    try {
      window.sessionStorage.setItem(SELECTED_PROPERTY_STORAGE_KEY, propertyId);
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }, []);

  const activePropertyId = selectedPropertyId || session?.activePropertyId || "";

  React.useEffect(() => {
    if (!activePropertyId) return;
    let active = true;
    void portalOverviewService.getOwnerDashboard(activePropertyId).then((res) => {
      if (active && res.success) {
        setNotifications(res.data.notifications);
      }
    });
    return () => {
      active = false;
    };
  }, [activePropertyId]);

  const navItems = session
    ? filterNavByPermissions(OWNER_NAV_ITEMS, session.permissions)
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
        portalLabel="Owner / Admin ERP"
        navItems={navItems}
        session={session}
        properties={properties}
        selectedPropertyId={activePropertyId}
        onPropertyChange={handlePropertyChange}
        notifications={notifications}
        footerNote="Phase 03 Foundation · Mock API Mode"
      >
        {children}
      </PortalShell>
    </OwnerProvider>
  );
}
