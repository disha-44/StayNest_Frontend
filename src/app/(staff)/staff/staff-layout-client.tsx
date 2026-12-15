"use client";

import * as React from "react";
import { PortalShell } from "@/components/layout/portal-shell";
import { STAFF_NAV_ITEMS } from "@/lib/config/navigation";
import { authService } from "@/mock/services/portal-services";
import type { UserSessionDto } from "@/types/entities";

export function StaffLayoutClient({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<UserSessionDto | null>(null);

  React.useEffect(() => {
    let active = true;
    void authService.getDemoSession("staff").then((res) => {
      if (active && res.success) {
        setSession(res.data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PortalShell
      portalLabel="Staff Portal"
      navItems={STAFF_NAV_ITEMS}
      session={session}
    >
      {children}
    </PortalShell>
  );
}
