"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  ChevronDown,
  LogOut,
  Menu,
  ShieldCheck,
} from "lucide-react";
import { PortalIcon } from "@/components/layout/portal-icon";
import { BrandMark } from "@/components/shared/brand-mark";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PortalNavItem } from "@/lib/config/navigation";
import { cn } from "@/lib/utils/cn";
import { authService } from "@/modules/auth";
import type {
  PropertySummaryDto,
  UserSessionDto,
  WorkspaceNotificationDto,
} from "@/types/entities";

export interface PortalShellProps {
  portalLabel: string;
  navItems: PortalNavItem[];
  session: UserSessionDto | null;
  properties?: PropertySummaryDto[];
  selectedPropertyId?: string;
  onPropertyChange?: (propertyId: string) => void;
  notifications?: WorkspaceNotificationDto[];
  headerSubtitle?: string;
  sidebarSummary?: React.ReactNode;
  footerNote?: string;
  children: React.ReactNode;
}

export function PortalShell({
  portalLabel,
  navItems,
  session,
  properties = [],
  selectedPropertyId,
  onPropertyChange,
  notifications = [],
  headerSubtitle,
  sidebarSummary,
  footerNote = "Demo Workspace · Mock API Mode",
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const handleSignOut = React.useCallback(async () => {
    await authService.clearDemoSession();
    router.push("/login");
  }, [router]);

  const groupedNav = React.useMemo(() => {
    const groups: { name: string; items: PortalNavItem[] }[] = [];
    for (const item of navItems) {
      let existing = groups.find((g) => g.name === item.group);
      if (!existing) {
        existing = { name: item.group, items: [] };
        groups.push(existing);
      }
      existing.items.push(item);
    }
    return groups;
  }, [navItems]);

  const bottomNavItems = React.useMemo(
    () => navItems.filter((item) => item.isBottomNav).slice(0, 4),
    [navItems],
  );

  const activeProperty =
    properties.find((p) => p.id === selectedPropertyId) ?? properties[0];

  const renderSidebarLinks = (onNavigate?: () => void) => (
    <div className="flex flex-1 flex-col overflow-y-auto px-3 py-2">
      {groupedNav.map((group) => (
        <div key={group.name} className="mb-4">
          <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.11em] text-white/55">
            {group.name}
          </p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const baseHref = item.href.split("#")[0];
              const isRootPortalRoute =
                baseHref === "/admin" || baseHref === "/portal" || baseHref === "/staff";
              const isActive = item.href.includes("#")
                ? false
                : isRootPortalRoute
                  ? pathname === baseHref
                  : pathname === baseHref || pathname.startsWith(`${baseHref}/`);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex min-h-[44px] items-center gap-3 rounded-[10px] px-3 py-2.5 text-[13px] font-medium transition-colors duration-[var(--duration-control)] staynest-focus",
                    isActive
                      ? "bg-brand-lime font-bold text-brand-dark"
                      : "text-white/80 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <PortalIcon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
                  <span className="leading-snug">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const sidebarFooter = (
    <div className="border-t border-white/15 px-4 pt-4 pb-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
        Switch experience
      </p>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <Link
          href="/"
          className="flex min-h-[36px] items-center justify-center rounded-[8px] border border-white/20 px-2 text-xs font-medium text-white/90 hover:bg-white/10 staynest-focus"
        >
          Public
        </Link>
        <Link
          href="/admin"
          className="flex min-h-[36px] items-center justify-center rounded-[8px] border border-white/20 px-2 text-xs font-medium text-white/90 hover:bg-white/10 staynest-focus"
        >
          Owner
        </Link>
        <Link
          href="/portal"
          className="flex min-h-[36px] items-center justify-center rounded-[8px] border border-white/20 px-2 text-xs font-medium text-white/90 hover:bg-white/10 staynest-focus"
        >
          Resident
        </Link>
        <Link
          href="/staff"
          className="flex min-h-[36px] items-center justify-center rounded-[8px] border border-white/20 px-2 text-xs font-medium text-white/90 hover:bg-white/10 staynest-focus"
        >
          Staff
        </Link>
      </div>
      <p className="mt-3 text-[11px] text-white/55">
        {footerNote}
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Desktop Fixed Sidebar (256px) */}
      <aside
        aria-label={`${portalLabel} navigation`}
        className="fixed inset-y-0 left-0 z-30 hidden w-[var(--sidebar-width)] flex-col bg-brand-dark text-white lg:flex"
      >
        <div className="px-5 pt-6 pb-4">
          <BrandMark href="/" inverted />
        </div>
        {sidebarSummary && <div className="px-4 pb-3">{sidebarSummary}</div>}
        {renderSidebarLinks()}
        {sidebarFooter}
      </aside>

      {/* Mobile Navigation Drawer */}
      <Drawer open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <DrawerContent
          side="left"
          className="border-r-0 bg-brand-dark p-0 text-white"
        >
          <DrawerHeader className="px-5 pt-6 pb-4">
            <DrawerTitle className="text-white">
              <BrandMark href="/" inverted />
            </DrawerTitle>
          </DrawerHeader>
          {sidebarSummary && <div className="px-4 pb-3">{sidebarSummary}</div>}
          {renderSidebarLinks(() => setMobileMenuOpen(false))}
          <div className="pb-4">{sidebarFooter}</div>
        </DrawerContent>
      </Drawer>

      {/* Main Workspace */}
      <div className="flex min-h-screen flex-col lg:pl-[var(--sidebar-width)]">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur-xs">
          <div className="flex h-[68px] items-center justify-between gap-2.5 px-4 sm:px-6 lg:h-[76px] lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <Button
                variant="outline"
                size="icon"
                className="shrink-0 lg:hidden"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </Button>

              <div className="shrink-0 lg:hidden">
                <BrandMark href="/" compact />
              </div>

              <div className="hidden min-w-0 lg:block">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  {portalLabel}
                </p>
                <p className="truncate text-sm font-bold text-foreground">
                  {headerSubtitle
                    ? headerSubtitle
                    : activeProperty
                      ? `${activeProperty.name} · ${activeProperty.locality}`
                      : "StayNest ERP"}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              {properties.length > 0 && onPropertyChange && selectedPropertyId && (
                <div className="hidden sm:block sm:w-[220px]">
                  <Select value={selectedPropertyId} onValueChange={onPropertyChange}>
                    <SelectTrigger
                      aria-label="Active property"
                      className="min-h-[44px] text-sm"
                    >
                      <Building2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <SelectValue placeholder="Select property" />
                    </SelectTrigger>
                    <SelectContent>
                      {properties.map((prop) => (
                        <SelectItem key={prop.id} value={prop.id}>
                          {prop.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <Badge variant="lilac" className="hidden md:inline-flex">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mock API Mode
              </Badge>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Workspace demo notifications"
                    className="relative"
                  >
                    <Bell className="h-4 w-4" aria-hidden="true" />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute right-2.5 top-2.5 h-2 w-2 rounded-full",
                        notifications.length > 0 ? "bg-warning" : "bg-primary/60",
                      )}
                    />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[300px] sm:w-[320px]">
                  <DropdownMenuLabel className="flex items-center justify-between">
                    <span>Demo notifications</span>
                    <Badge variant="neutral" className="text-[10px]">
                      Illustrative
                    </Badge>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {notifications.length > 0 ? (
                    notifications.map((note) => (
                      <DropdownMenuItem key={note.id} asChild>
                        <Link href={note.href} className="flex flex-col items-start gap-0.5 py-2">
                          <span className="text-xs font-semibold text-foreground">
                            {note.title}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {note.detail}
                          </span>
                        </Link>
                      </DropdownMenuItem>
                    ))
                  ) : (
                    <div className="px-3 py-3 text-xs text-muted-foreground">
                      Demo notifications are illustrative for active workspace items.
                    </div>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Account menu"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-card p-1 pr-2.5 staynest-focus cursor-pointer hover:bg-muted"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarFallback>{session?.avatarInitials ?? "SN"}</AvatarFallback>
                    </Avatar>
                    <span className="hidden text-left text-xs font-semibold text-foreground sm:inline">
                      {session ? session.displayName.split(" ")[0] : "Loading"}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel>{session?.displayName ?? "StayNest User"}</DropdownMenuLabel>
                  <div className="px-3 pb-2 text-xs text-muted-foreground">
                    <p className="truncate">{session?.email ?? "No active session"}</p>
                    {session?.orgName && (
                      <p className="mt-0.5 truncate text-[11px] font-medium text-foreground">
                        {session.orgName}
                      </p>
                    )}
                    {session?.role && (
                      <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                        {session.role.replaceAll("_", " ")} · Demo profile
                      </p>
                    )}
                  </div>
                  <DropdownMenuSeparator />
                  {navItems.some((item) => item.href === "/admin/settings") && (
                    <DropdownMenuItem asChild>
                      <Link href="/admin/settings">Property Settings</Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <Link href="/">Public website</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/login">
                      Switch demo account
                    </Link>
                  </DropdownMenuItem>
                  {session && (
                    <DropdownMenuItem onSelect={() => void handleSignOut()}>
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Sign out
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {properties.length > 0 && onPropertyChange && selectedPropertyId && (
            <div className="flex items-center justify-between gap-2 border-t border-border/70 bg-muted/40 px-4 py-2 sm:hidden">
              <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Property
              </span>
              <div className="min-w-0 flex-1 max-w-[240px]">
                <Select value={selectedPropertyId} onValueChange={onPropertyChange}>
                  <SelectTrigger
                    aria-label="Active property on mobile"
                    className="min-h-[38px] bg-card text-xs"
                  >
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <SelectValue placeholder="Select property" />
                  </SelectTrigger>
                  <SelectContent>
                    {properties.map((prop) => (
                      <SelectItem key={prop.id} value={prop.id}>
                        {prop.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </header>

        {/* Main Content Area */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-[var(--page-gutter)] py-6 staynest-mobile-content lg:pb-12 lg:pt-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (72px + safe area) */}
      <nav
        aria-label="Mobile navigation"
        className="staynest-bottom-nav fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-border bg-card px-2 pt-1.5 lg:hidden"
      >
        {bottomNavItems.map((item) => {
          const baseHref = item.href.split("#")[0];
          const isRootPortalRoute =
            baseHref === "/admin" || baseHref === "/portal" || baseHref === "/staff";
          const isActive = item.href.includes("#")
            ? false
            : isRootPortalRoute
              ? pathname === baseHref
              : pathname === baseHref || pathname.startsWith(`${baseHref}/`);
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[12px] px-1 py-1 text-[11px] font-semibold transition-colors staynest-focus",
                isActive
                  ? "bg-secondary text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <PortalIcon name={item.icon} className="h-5 w-5 shrink-0" />
              <span className="truncate">{item.shortLabel ?? item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[12px] px-1 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground staynest-focus cursor-pointer"
        >
          <Menu className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
