import * as React from "react";
import type { Metadata } from "next";
import { buildNoIndexMetadata } from "@/lib/config/seo";
import { StaffLayoutClient } from "./staff-layout-client";

export const metadata: Metadata = buildNoIndexMetadata(
  "Staff Portal",
  "Private StayNest staff operations workspace.",
);

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return <StaffLayoutClient>{children}</StaffLayoutClient>;
}
