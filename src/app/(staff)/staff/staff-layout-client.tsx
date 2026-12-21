"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { PortalShell } from "@/components/layout/portal-shell";
import { Button } from "@/components/ui/button";
import { filterNavByPermissions, STAFF_NAV_ITEMS } from "@/lib/config/navigation";
import { authService } from "@/mock/services/portal-services";
import type { UserSessionDto } from "@/types/entities";

export function StaffLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [session, setSession] = React.useState<UserSessionDto | null>(null);
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [hasBaseStaffAccess, setHasBaseStaffAccess] = React.useState(false);
  const [isInitializing, setIsInitializing] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    const search =
      typeof window !== "undefined" ? window.location.search : "";
    const effectivePath = `${pathname ?? "/staff"}${search}`;

    async function validateStaffAccess() {
      const routeRes = await authService.getDemoSession("staff", {
        pathname: effectivePath,
      });
      if (!active) return;

      if (routeRes.success) {
        setHasBaseStaffAccess(true);
        setSession(routeRes.data);
        setAuthError(null);
        setIsInitializing(false);
        return;
      }

      const baseRes = await authService.getDemoSession("staff");
      if (!active) return;

      if (baseRes.success) {
        setHasBaseStaffAccess(true);
        setSession(baseRes.data);
        setAuthError(routeRes.error.message);
      } else {
        setHasBaseStaffAccess(false);
        setSession(null);
        setAuthError(routeRes.error.message);
      }
      setIsInitializing(false);
    }

    void validateStaffAccess();
    return () => {
      active = false;
    };
  }, [pathname]);

  const navItems = session
    ? filterNavByPermissions(STAFF_NAV_ITEMS, session.permissions, session.role)
    : [];

  return (
    <PortalShell
      portalLabel={
        session?.orgName ? `Staff Portal · ${session.orgName}` : "Staff Portal"
      }
      navItems={navItems}
      session={session}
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
              authError ?? "Active staff demo session is required."
            }
          />
          <div className="flex flex-wrap gap-3">
            {hasBaseStaffAccess ? (
              <Button variant="outline" asChild>
                <Link href="/staff">Back to My Shift</Link>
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
  );
}
