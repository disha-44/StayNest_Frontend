"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { PortalShell } from "@/components/layout/portal-shell";
import { Button } from "@/components/ui/button";
import { STAFF_NAV_ITEMS } from "@/lib/config/navigation";
import { authService } from "@/mock/services/portal-services";
import type { UserSessionDto } from "@/types/entities";

export function StaffLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [session, setSession] = React.useState<UserSessionDto | null>(null);
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [isInitializing, setIsInitializing] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    void authService.getDemoSession("staff", { pathname: pathname ?? "/staff" }).then((res) => {
      if (!active) return;
      if (res.success) {
        setSession(res.data);
        setAuthError(null);
      } else {
        setSession(null);
        setAuthError(res.error.message);
      }
      setIsInitializing(false);
    });
    return () => {
      active = false;
    };
  }, [pathname]);

  return (
    <PortalShell
      portalLabel={
        session?.orgName ? `Staff Portal · ${session.orgName}` : "Staff Portal"
      }
      navItems={STAFF_NAV_ITEMS}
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
