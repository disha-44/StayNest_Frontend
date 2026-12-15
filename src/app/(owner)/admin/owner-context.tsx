"use client";

import * as React from "react";
import type { PropertySummaryDto, UserSessionDto } from "@/types/entities";

interface OwnerContextValue {
  session: UserSessionDto | null;
  properties: PropertySummaryDto[];
  selectedPropertyId: string;
  setSelectedPropertyId: (id: string) => void;
}

const OwnerContext = React.createContext<OwnerContextValue | null>(null);

export function OwnerProvider({
  value,
  children,
}: {
  value: OwnerContextValue;
  children: React.ReactNode;
}) {
  return <OwnerContext.Provider value={value}>{children}</OwnerContext.Provider>;
}

export function useOwnerContext(): OwnerContextValue {
  const ctx = React.useContext(OwnerContext);
  if (!ctx) {
    throw new Error("useOwnerContext must be used within OwnerProvider");
  }
  return ctx;
}
