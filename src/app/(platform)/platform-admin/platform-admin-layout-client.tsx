"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { PortalShell } from "@/components/layout/portal-shell";
import { Button } from "@/components/ui/button";
import { PLATFORM_ADMIN_NAV_ITEMS } from "@/lib/config/navigation";
import { authService } from "@/mock/services/portal-services";
import type { UserSessionDto } from "@/types/entities";

export function PlatformAdminLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [session, setSession] = React.useState<UserSessionDto | null>(null);
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [isInitializing, setIsInitializing] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    void authService
      .getDemoSession("platform-admin", {
        pathname: pathname ?? "/platform-admin",
      })
      .then((res) => {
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
      portalLabel="Platform Control Plane"
      navItems={PLATFORM_ADMIN_NAV_ITEMS}
      session={session}
      headerSubtitle="Strict Platform Super Admin Access Gate (Foundation)"
      footerNote="Platform Isolation Guard · Prompt 33"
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
              "Verified PLATFORM_SUPER_ADMIN demo session is required to access /platform-admin."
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
