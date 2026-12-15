import * as React from "react";
import type { Metadata } from "next";
import { buildNoIndexMetadata } from "@/lib/config/seo";
import { OwnerLayoutClient } from "./admin-layout-client";

export const metadata: Metadata = buildNoIndexMetadata(
  "Owner / Admin ERP",
  "Private StayNest property operations workspace.",
);

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  return <OwnerLayoutClient>{children}</OwnerLayoutClient>;
}
