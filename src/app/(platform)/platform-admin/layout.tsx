import * as React from "react";
import type { Metadata } from "next";
import { buildNoIndexMetadata } from "@/lib/config/seo";
import { PlatformAdminLayoutClient } from "./platform-admin-layout-client";

export const metadata: Metadata = buildNoIndexMetadata(
  "Platform Control Plane",
  "Restricted StayNest platform administration access gate.",
);

export default function PlatformAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PlatformAdminLayoutClient>{children}</PlatformAdminLayoutClient>;
}
