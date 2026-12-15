import * as React from "react";
import { PublicFooter } from "@/components/public/public-footer";
import { PublicHeader } from "@/components/public/public-header";

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[12px] focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
      >
        Skip to main content
      </a>

      <PublicHeader />

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1440px] flex-1 px-[var(--page-gutter)] py-6 sm:py-8 lg:py-10"
      >
        {children}
      </main>

      <PublicFooter />
    </div>
  );
}
