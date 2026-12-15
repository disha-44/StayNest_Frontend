import * as React from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/layout/auth-shell";
import { buildNoIndexMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildNoIndexMetadata(
  "Sign In",
  "Role workspace authentication entry for StayNest portals.",
);

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthShell>{children}</AuthShell>;
}
