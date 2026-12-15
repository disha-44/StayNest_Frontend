import * as React from "react";
import type { Metadata } from "next";
import { buildNoIndexMetadata } from "@/lib/config/seo";
import { ResidentLayoutClient } from "./portal-layout-client";

export const metadata: Metadata = buildNoIndexMetadata(
  "Resident Portal",
  "Private StayNest resident portal.",
);

export default function ResidentLayout({ children }: { children: React.ReactNode }) {
  return <ResidentLayoutClient>{children}</ResidentLayoutClient>;
}
