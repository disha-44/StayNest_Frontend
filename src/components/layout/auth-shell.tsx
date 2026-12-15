import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/shared/brand-mark";
import { Button } from "@/components/ui/button";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-[var(--page-gutter)] py-5">
        <BrandMark href="/" />
        <Button variant="ghost" size="sm" asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to public site
          </Link>
        </Button>
      </header>

      <main className="flex flex-1 items-center justify-center px-[var(--page-gutter)] py-8">
        <div className="w-full max-w-[460px]">{children}</div>
      </main>

      <footer className="py-5 text-center text-xs text-muted-foreground">
        StayNest Authentication Foundation · Role-based Portal Entry
      </footer>
    </div>
  );
}
