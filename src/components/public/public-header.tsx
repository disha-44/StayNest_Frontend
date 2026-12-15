"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Menu } from "lucide-react";
import { BrandMark } from "@/components/shared/brand-mark";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils/cn";

const PUBLIC_LINKS = [
  { label: "Home", href: "/" },
  { label: "Explore PGs", href: "/properties" },
  { label: "About", href: "/about" },
  { label: "FAQ", href: "/faq" },
  { label: "House Rules", href: "/rules" },
  { label: "Meal Menu", href: "/menu" },
  { label: "Contact", href: "/contact" },
] as const;

function DesktopNavMarkup({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="Primary public navigation"
      className="hidden items-center gap-0.5 lg:flex xl:gap-1"
    >
      {PUBLIC_LINKS.map((item) => {
        const isActive =
          Boolean(pathname) &&
          (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex min-h-[44px] whitespace-nowrap items-center rounded-[10px] px-2.5 py-2 text-[13px] font-semibold transition-colors duration-[var(--duration-control)] staynest-focus xl:px-3.5 xl:text-sm",
              isActive
                ? "bg-secondary text-primary"
                : "text-foreground/80 hover:bg-muted hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function DesktopNavWithPath() {
  const pathname = usePathname();
  return <DesktopNavMarkup pathname={pathname} />;
}

function MobileNavMarkup({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <nav
      aria-label="Mobile public navigation"
      className="flex flex-1 flex-col gap-1.5 pt-2"
    >
      {PUBLIC_LINKS.map((item) => {
        const isActive =
          Boolean(pathname) &&
          (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex min-h-[48px] items-center rounded-[12px] px-4 py-2.5 text-base font-semibold transition-colors staynest-focus",
              isActive
                ? "bg-secondary text-primary"
                : "text-foreground hover:bg-muted",
            )}
          >
            {item.label}
          </Link>
        );
      })}

      <div className="mt-4 grid gap-2.5 border-t border-border pt-4">
        <Button variant="outline" asChild>
          <Link href="/login" onClick={onNavigate}>
            Login
          </Link>
        </Button>
        <Button variant="primary" asChild>
          <Link href="/list-your-property" onClick={onNavigate}>
            <Building2 className="h-4 w-4" aria-hidden="true" />
            List Your Property
          </Link>
        </Button>
      </div>
    </nav>
  );
}

function MobileNavWithPath({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  return <MobileNavMarkup pathname={pathname} onNavigate={onNavigate} />;
}

export function PublicHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-xs">
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-4 px-[var(--page-gutter)]">
        <BrandMark href="/" />

        <React.Suspense fallback={<DesktopNavMarkup pathname="" />}>
          <DesktopNavWithPath />
        </React.Suspense>

        <div className="hidden items-center gap-2.5 lg:flex">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/login">Login</Link>
          </Button>
          <Button variant="primary" size="sm" asChild>
            <Link href="/list-your-property">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              List Your Property
            </Link>
          </Button>
        </div>

        <Button
          variant="outline"
          size="icon"
          className="lg:hidden"
          aria-label="Open navigation menu"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen(true)}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>
      </div>

      <Drawer open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <DrawerContent side="right">
          <DrawerHeader>
            <DrawerTitle>
              <BrandMark href="/" />
            </DrawerTitle>
          </DrawerHeader>

          <React.Suspense
            fallback={
              <MobileNavMarkup
                pathname=""
                onNavigate={() => setMobileMenuOpen(false)}
              />
            }
          >
            <MobileNavWithPath onNavigate={() => setMobileMenuOpen(false)} />
          </React.Suspense>
        </DrawerContent>
      </Drawer>
    </header>
  );
}
