import type { NavIconName } from "@/lib/config/navigation";

export type OwnerModuleSection =
  | "rooms"
  | "bookings"
  | "residents"
  | "finance"
  | "staff"
  | "services"
  | "inventory"
  | "reports"
  | "settings"
  | "masters"
  | "website";

export interface OwnerModuleDefinition {
  section: OwnerModuleSection;
  group: "Main navigation" | "Configuration";
  title: string;
  subtitle: string;
  icon: NavIconName;
  plannedPhaseLabel: string;
  capabilities: string[];
}

export const OWNER_MODULE_DEFINITIONS: Record<
  OwnerModuleSection,
  OwnerModuleDefinition
> = {
  rooms: {
    section: "rooms",
    group: "Main navigation",
    title: "Rooms & bed inventory",
    subtitle:
      "Foundation workspace preview for room categories, physical rooms, and bed allocation states.",
    icon: "bed",
    plannedPhaseLabel: "Phase 03 Operations",
    capabilities: [
      "Manage physical rooms, floor assignments, and room categories",
      "Track bed lifecycle states (Available, Occupied, Held, Blocked)",
      "Control public listing visibility separately from operational status",
    ],
  },
  bookings: {
    section: "bookings",
    group: "Main navigation",
    title: "Bookings & move-ins",
    subtitle:
      "Foundation workspace preview for guest inquiries, visit requests, and confirmed arrivals.",
    icon: "calendar",
    plannedPhaseLabel: "Phase 03 Operations",
    capabilities: [
      "Convert qualified public inquiries into confirmed move-in bookings",
      "Review scheduled property visits and move-in readiness",
      "Assign beds during resident check-in without premature holds",
    ],
  },
  residents: {
    section: "residents",
    group: "Main navigation",
    title: "Residents & stays",
    subtitle:
      "Foundation workspace preview for active resident stays, onboarding checks, and notice periods.",
    icon: "users",
    plannedPhaseLabel: "Phase 03 Operations",
    capabilities: [
      "Maintain resident profiles, stay timelines, and emergency contacts",
      "Manage KYC verification checklists and digital check-in agreements",
      "Handle notice period tracking, transfers, and check-out clearances",
    ],
  },
  finance: {
    section: "finance",
    group: "Main navigation",
    title: "Rent & finance",
    subtitle:
      "Foundation workspace preview for monthly billing cycles, receipts, and outstanding dues.",
    icon: "wallet",
    plannedPhaseLabel: "Phase 04 Billing",
    capabilities: [
      "Generate monthly rent and utility invoices per stay",
      "Record verified receipts across configured payment modes",
      "Monitor overdue balances and security deposit adjustments",
    ],
  },
  staff: {
    section: "staff",
    group: "Main navigation",
    title: "Staff & permissions",
    subtitle:
      "Foundation workspace preview for property managers, housekeeping, kitchen, and security roles.",
    icon: "shield",
    plannedPhaseLabel: "Phase 05 Workforce",
    capabilities: [
      "Assign staff members across one or more properties",
      "Configure role-based module permissions cleanly",
      "Coordinate shift handovers and operational ownership",
    ],
  },
  services: {
    section: "services",
    group: "Main navigation",
    title: "Service requests",
    subtitle:
      "Foundation workspace preview for resident maintenance, cleaning, and support tickets.",
    icon: "wrench",
    plannedPhaseLabel: "Phase 05 Operations",
    capabilities: [
      "Triage open plumbing, electrical, Wi-Fi, and housekeeping requests",
      "Assign tasks to on-duty staff and track completion timelines",
      "Link recurring maintenance checks to rooms and shared zones",
    ],
  },
  inventory: {
    section: "inventory",
    group: "Main navigation",
    title: "Inventory & stock",
    subtitle:
      "Foundation workspace preview for consumables, housekeeping stock, and reorder alerts.",
    icon: "package",
    plannedPhaseLabel: "Phase 06 Inventory",
    capabilities: [
      "Monitor consumable quantities against reorder thresholds",
      "Log stock issues against staff tasks and kitchen operations",
      "Audit property supplies across storage locations",
    ],
  },
  reports: {
    section: "reports",
    group: "Main navigation",
    title: "Operational reports",
    subtitle:
      "Foundation workspace preview for occupancy utilization, collection efficiency, and exports.",
    icon: "bar-chart",
    plannedPhaseLabel: "Phase 06 Analytics",
    capabilities: [
      "Compare monthly billed vs collected performance across properties",
      "Review occupancy trends and room-category demand",
      "Export CSV summaries with permission-gated controls",
    ],
  },
  settings: {
    section: "settings",
    group: "Configuration",
    title: "Property settings",
    subtitle:
      "Foundation workspace preview for property metadata, policies, billing defaults, and meal setup.",
    icon: "settings",
    plannedPhaseLabel: "Phase 03 Configuration",
    capabilities: [
      "Configure property identity, accommodation type, and contact channels",
      "Define property-specific house rules, cancellation terms, and due dates",
      "Enable optional meal service configuration for resident portals",
    ],
  },
  masters: {
    section: "masters",
    group: "Configuration",
    title: "Dynamic masters",
    subtitle:
      "Foundation workspace preview for configurable accommodation, room, finance, and operations taxonomies.",
    icon: "sliders",
    plannedPhaseLabel: "Phase 03 Configuration",
    capabilities: [
      "Standardize room types, sharing modes, bed types, and cooling types",
      "Configure payment modes, charge heads, deposit types, and statuses",
      "Avoid hardcoded dropdowns across public and ERP modules",
    ],
  },
  website: {
    section: "website",
    group: "Configuration",
    title: "Website & listing management",
    subtitle:
      "Foundation workspace preview for public catalogue copy, room photos, and approved gallery order.",
    icon: "globe",
    plannedPhaseLabel: "Phase 03 Publishing",
    capabilities: [
      "Control public property publishing and approved gallery images",
      "Sync room-category descriptions, starting rents, and included services",
      "Review weekly public meal menus and property rule summaries",
    ],
  },
};

export const OWNER_MODULE_LIST: OwnerModuleDefinition[] = Object.values(
  OWNER_MODULE_DEFINITIONS,
);

export function getOwnerModuleDefinition(
  section: string,
): OwnerModuleDefinition | undefined {
  return OWNER_MODULE_DEFINITIONS[section as OwnerModuleSection];
}
