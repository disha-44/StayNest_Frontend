import type { PermissionCode, RoleCode } from "@/types/common";

export type NavIconName =
  | "home"
  | "grid"
  | "bed"
  | "calendar"
  | "users"
  | "wallet"
  | "file-text"
  | "clock"
  | "wrench"
  | "sparkles"
  | "utensils"
  | "wifi"
  | "message-square"
  | "star"
  | "package"
  | "shopping-cart"
  | "key"
  | "shield"
  | "bar-chart"
  | "settings"
  | "sliders"
  | "image"
  | "bell"
  | "user"
  | "globe";

export interface PortalNavItem {
  id: string;
  group: string;
  label: string;
  shortLabel?: string;
  href: string;
  icon: NavIconName;
  requiredPermission?: PermissionCode;
  requiredAnyPermissions?: PermissionCode[];
  requiredRoles?: RoleCode[];
  isBottomNav?: boolean;
}

export const PUBLIC_NAV_ITEMS: PortalNavItem[] = [
  { id: "explore", group: "Public", label: "Explore rooms", href: "/", icon: "home" },
  { id: "login", group: "Public", label: "Portal sign in", href: "/login", icon: "user" },
];

export const OWNER_NAV_ITEMS: PortalNavItem[] = [
  {
    id: "overview",
    group: "Main navigation",
    label: "Overview",
    shortLabel: "Home",
    href: "/admin",
    icon: "grid",
    isBottomNav: true,
  },
  {
    id: "rooms",
    group: "Main navigation",
    label: "Rooms",
    shortLabel: "Rooms",
    href: "/admin/rooms",
    icon: "bed",
    requiredPermission: "room.publish",
    isBottomNav: true,
  },
  {
    id: "bookings",
    group: "Main navigation",
    label: "Bookings",
    shortLabel: "Bookings",
    href: "/admin/bookings",
    icon: "calendar",
    requiredPermission: "booking.create",
    isBottomNav: true,
  },
  {
    id: "residents",
    group: "Main navigation",
    label: "Residents",
    href: "/admin/residents",
    icon: "users",
    requiredPermission: "stay.checkin",
  },
  {
    id: "finance",
    group: "Main navigation",
    label: "Rent & Finance",
    shortLabel: "Rent",
    href: "/admin/finance",
    icon: "wallet",
    requiredPermission: "invoice.issue",
    isBottomNav: true,
  },
  {
    id: "staff",
    group: "Main navigation",
    label: "Staff",
    href: "/admin/staff",
    icon: "shield",
    requiredPermission: "staff.manage",
  },
  {
    id: "services",
    group: "Main navigation",
    label: "Service Requests",
    href: "/admin/services",
    icon: "wrench",
    requiredPermission: "workorder.assign",
  },
  {
    id: "inventory",
    group: "Main navigation",
    label: "Inventory",
    href: "/admin/inventory",
    icon: "package",
    requiredPermission: "stock.issue",
  },
  {
    id: "meals",
    group: "Main navigation",
    label: "Meals & Dining",
    href: "/admin/meals",
    icon: "utensils",
    requiredAnyPermissions: ["property.manage", "stay.checkin"],
  },
  {
    id: "reports",
    group: "Main navigation",
    label: "Reports",
    href: "/admin/reports",
    icon: "bar-chart",
    requiredPermission: "report.export",
  },
  {
    id: "settings",
    group: "Configuration",
    label: "Settings & Configuration",
    href: "/admin/settings",
    icon: "settings",
    requiredAnyPermissions: ["property.manage", "org.manage"],
  },
  {
    id: "masters",
    group: "Configuration",
    label: "Dynamic Masters",
    href: "/admin/masters",
    icon: "sliders",
    requiredPermission: "org.manage",
    requiredRoles: ["ORG_OWNER", "ORG_ADMIN"],
  },
  {
    id: "website",
    group: "Configuration",
    label: "Website / Listing Management",
    href: "/admin/website",
    icon: "globe",
    requiredPermission: "cms.publish",
  },
];

export const RESIDENT_NAV_ITEMS: PortalNavItem[] = [
  {
    id: "dashboard",
    group: "Your stay",
    label: "Dashboard",
    shortLabel: "Home",
    href: "/portal",
    icon: "home",
    isBottomNav: true,
  },
  {
    id: "stay",
    group: "Your stay",
    label: "My Stay",
    shortLabel: "Stay",
    href: "/portal/stay",
    icon: "bed",
    isBottomNav: true,
  },
  {
    id: "payments",
    group: "Your stay",
    label: "Payments",
    shortLabel: "Pay",
    href: "/portal/payments",
    icon: "wallet",
    isBottomNav: true,
  },
  {
    id: "service-requests",
    group: "Self-service & dining",
    label: "Service Requests",
    shortLabel: "Requests",
    href: "/portal/service-requests",
    icon: "wrench",
    isBottomNav: true,
  },
  {
    id: "meals",
    group: "Self-service & dining",
    label: "Meals",
    shortLabel: "Meals",
    href: "/portal/meals",
    icon: "utensils",
  },
  {
    id: "notices",
    group: "Residence & account",
    label: "Notices & Information",
    shortLabel: "Notices",
    href: "/portal/notices",
    icon: "bell",
  },
  {
    id: "profile",
    group: "Residence & account",
    label: "My Profile",
    shortLabel: "Profile",
    href: "/portal/profile",
    icon: "user",
  },
];

export const STAFF_NAV_ITEMS: PortalNavItem[] = [
  {
    id: "shift",
    group: "Operations",
    label: "My shift",
    shortLabel: "Shift",
    href: "/staff",
    icon: "grid",
    isBottomNav: true,
  },
  {
    id: "tasks",
    group: "Operations",
    label: "Assigned tasks",
    shortLabel: "Tasks",
    href: "/staff?section=tasks",
    icon: "sparkles",
    requiredAnyPermissions: ["workorder.assign", "stay.checkin", "booking.create"],
    isBottomNav: true,
  },
  {
    id: "services",
    group: "Operations",
    label: "Service queue",
    shortLabel: "Queue",
    href: "/staff?section=services",
    icon: "wrench",
    requiredPermission: "workorder.assign",
    requiredRoles: ["RECEPTIONIST", "HOUSEKEEPING", "SECURITY"],
    isBottomNav: true,
  },
  {
    id: "stock",
    group: "Operations",
    label: "Stock issues",
    shortLabel: "Stock",
    href: "/staff?section=stock",
    icon: "package",
    requiredPermission: "stock.issue",
    requiredRoles: ["STOREKEEPER", "HOUSEKEEPING", "KITCHEN_STAFF"],
    isBottomNav: true,
  },
  {
    id: "meals",
    group: "Operations",
    label: "Kitchen & meals",
    shortLabel: "Meals",
    href: "/staff?section=meals",
    icon: "utensils",
    requiredRoles: ["KITCHEN_STAFF"],
  },
  {
    id: "finance",
    group: "Operations",
    label: "Accounts & billing",
    shortLabel: "Accounts",
    href: "/staff?section=finance",
    icon: "wallet",
    requiredAnyPermissions: ["invoice.issue", "payment.record"],
    requiredRoles: ["ACCOUNTANT", "RECEPTIONIST"],
  },
  {
    id: "gate",
    group: "Operations",
    label: "Gate register",
    href: "/staff?section=gate",
    icon: "shield",
    requiredPermission: "workorder.assign",
    requiredRoles: ["SECURITY"],
  },
  {
    id: "profile",
    group: "Account",
    label: "My profile",
    href: "/staff?section=profile",
    icon: "user",
  },
];

export const PLATFORM_ADMIN_NAV_ITEMS: PortalNavItem[] = [
  {
    id: "platform-overview",
    group: "Platform Control Plane",
    label: "Platform Overview",
    shortLabel: "Platform",
    href: "/platform-admin",
    icon: "shield",
    requiredPermission: "platform.manage",
    isBottomNav: true,
  },
];

export function filterNavByPermissions(
  items: PortalNavItem[],
  userPermissions: PermissionCode[],
  userRole?: RoleCode,
): PortalNavItem[] {
  return items.filter((item) => {
    if (
      item.requiredRoles &&
      userRole &&
      !item.requiredRoles.includes(userRole)
    ) {
      return false;
    }
    if (
      item.requiredPermission &&
      !userPermissions.includes(item.requiredPermission)
    ) {
      return false;
    }
    if (
      item.requiredAnyPermissions &&
      !item.requiredAnyPermissions.some((p) => userPermissions.includes(p))
    ) {
      return false;
    }
    return true;
  });
}
