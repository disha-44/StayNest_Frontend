"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { authService, type UserSessionDto } from "@/modules/auth";
import {
  residentPortalService,
  type ResidentDashboardDto,
} from "@/modules/residents";

interface ResidentPortalContextValue {
  session: UserSessionDto | null;
  dashboard: ResidentDashboardDto | null;
  isLoading: boolean;
  errorMessage: string | null;
  requestId?: string;
  refreshResidentContext: () => Promise<void>;
}

const ResidentPortalContext =
  React.createContext<ResidentPortalContextValue | null>(null);

export function ResidentPortalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [session, setSession] = React.useState<UserSessionDto | null>(null);
  const [dashboard, setDashboard] = React.useState<ResidentDashboardDto | null>(
    null,
  );
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(
    undefined,
  );

  const loadContext = React.useCallback(async () => {
    const [sessionRes, dashRes] = await Promise.all([
      authService.getDemoSession("resident"),
      residentPortalService.getDashboard(),
    ]);

    if (!sessionRes.success) {
      setSession(null);
      setDashboard(null);
      setErrorMessage(sessionRes.error.message);
      setRequestId(sessionRes.requestId);
      setIsLoading(false);
      return;
    }

    setSession(sessionRes.data);
    if (dashRes.success) {
      setDashboard(dashRes.data);
      setErrorMessage(null);
      setRequestId(dashRes.requestId);
    } else {
      setDashboard(null);
      setErrorMessage(dashRes.error.message);
      setRequestId(dashRes.requestId);
    }
    setIsLoading(false);
  }, []);

  React.useEffect(() => {
    let active = true;
    async function init() {
      const [sessionRes, dashRes] = await Promise.all([
        authService.getDemoSession("resident"),
        residentPortalService.getDashboard(),
      ]);
      if (!active) return;

      if (!sessionRes.success) {
        setSession(null);
        setDashboard(null);
        setErrorMessage(sessionRes.error.message);
        setRequestId(sessionRes.requestId);
        setIsLoading(false);
        return;
      }

      setSession(sessionRes.data);
      if (dashRes.success) {
        setDashboard(dashRes.data);
        setErrorMessage(null);
        setRequestId(dashRes.requestId);
      } else {
        setDashboard(null);
        setErrorMessage(dashRes.error.message);
        setRequestId(dashRes.requestId);
      }
      setIsLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, [pathname]);

  const value = React.useMemo<ResidentPortalContextValue>(
    () => ({
      session,
      dashboard,
      isLoading,
      errorMessage,
      requestId,
      refreshResidentContext: loadContext,
    }),
    [session, dashboard, isLoading, errorMessage, requestId, loadContext],
  );

  return (
    <ResidentPortalContext.Provider value={value}>
      {children}
    </ResidentPortalContext.Provider>
  );
}

export function useResidentPortal(): ResidentPortalContextValue {
  const ctx = React.useContext(ResidentPortalContext);
  if (!ctx) {
    throw new Error(
      "useResidentPortal must be used within ResidentPortalProvider",
    );
  }
  return ctx;
}
