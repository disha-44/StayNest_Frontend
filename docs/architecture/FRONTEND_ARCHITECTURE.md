# StayNest — Frontend Architecture (Phase 01)

## 1. Architectural Goals

StayNest is a multi-property PG, Hostel, and Co-Living Management ERP built with **Next.js App Router**, **TypeScript (strict mode)**, **Tailwind CSS v4**, **shadcn/ui (Radix UI primitives)**, **Lucide React**, **React Hook Form**, **Zod**, and **Recharts**.

Phase 01 establishes a **frontend-first, API-ready foundation**:
- Zero backend infrastructure, database, ORM, or real authentication in Phase 01.
- Strict separation between UI presentation, application services, repository interfaces, and mock repositories.
- Dynamic master data (room categories, cooling types, bed types, amenities, meal slots) loaded through repositories rather than hardcoded in UI components.
- Support for four distinct user experiences with isolated route groups and navigation shells.

---

## 2. Folder Responsibilities

```text
src/
  app/
    (public)/          # Public website experience (/)
    (auth)/            # Authentication entry experience (/login)
    (owner)/admin/     # Owner & Admin ERP workspace (/admin)
    (resident)/portal/ # Resident self-service portal (/portal)
    (staff)/staff/     # Staff operations portal (/staff)
  components/
    ui/                # StayNest V2 primitives (Button, Input, Select, Dialog, Drawer, etc.)
    shared/            # BrandMark, StatusBadge, MetricCard, RevenueChartCard, RoomIllustration
    layout/            # PortalShell, PublicShell, AuthShell, AppProviders
    forms/             # FormField wrapper with accessible labels & Zod error display
    tables/            # DataTable & Pagination with loading/empty/error states
    feedback/          # Skeleton, EmptyState, ErrorState, LoadingIndicator, ToastProvider
  modules/             # Bounded domain contracts, permissions, Zod schemas & service exports
  lib/
    api/               # HttpApiClient, request ID generation, HTTP error normalization
    config/            # Centralized environment config & permission-filtered navigation maps
    constants/         # Central status presentation enum mapping
    utils/             # Class-name merging (cn), INR currency/date formatting, CSV safety
    validations/       # Reusable Zod schemas
  mock/
    data/              # Multi-property sample dataset & dynamic master records
    repositories/      # Repository interfaces (I*Repository) & Mock*Repository implementations
    services/          # Application service facade consumed by UI components
  types/
    api/               # Standard ApiResponse envelope, error codes, request configuration
    entities/          # Frontend DTOs for properties, masters, rooms, dashboards, sessions
    common/            # Shared primitives (EntityId, PaginationMeta, RoleCode, PermissionCode)
```

---

## 3. Routing & Multi-Portal Strategy

Each experience has its own route group, layout shell, and navigation structure while sharing the same V2 visual tokens:

| Experience | Route Group | URL Prefix | Shell Component |
|---|---|---|---|
| Public Website | `(public)` | `/` | `PublicShell` |
| Authentication | `(auth)` | `/login` | `AuthShell` |
| Owner / Admin ERP | `(owner)` | `/admin` | `PortalShell` (`OWNER_NAV_ITEMS`, permission-filtered + Property Switcher) |
| Resident Portal | `(resident)` | `/portal` | `PortalShell` (`RESIDENT_NAV_ITEMS`) |
| Staff Portal | `(staff)` | `/staff` | `PortalShell` (`STAFF_NAV_ITEMS`) |

### Multi-Property, Multi-Organization Foundation & Permission Readiness
- **Organization Hierarchy (Phase A/B):** `OrganizationDto` and `OrgMembershipDto` establish platform-level organization definitions (`org_sunrise_01` Sunrise Living Hospitality, `org_metro_02` Metro Nest Co-Living) with `ALL_ORG_PROPERTIES` vs `ASSIGNED_PROPERTIES` membership scopes and session-backed `orgId` context.
- **Centralized Tenant Context & Demo Auth Switching (`src/mock/repositories/tenant-context.ts`, `MockAuthSessionRepository`):** `resolveCallerContext()` derives the active caller (`userId`, `orgId`, `membershipId`, `role`, `permissions`, `propertyScopeMode`, `assignedPropertyIds`, `residentId`, `isPlatformSuperAdmin`) strictly from `runtimeActiveSessionState` (`staynest_demo_active_session_v2`), validating active organization and membership status without trusting client-supplied `orgId` parameters. `/login` and `PortalShell` support switching seeded demo accounts and clearing sessions (`clearDemoSession`), while operational HR records (`MOCK_OWNER_STAFF`) remain separate from authentication memberships (`OrgMembershipDto`).
- **Property Switcher Scoping:** `PortalShell` displays only properties permitted by `resolveCallerContext()` (`MockPropertyRepository.listProperties`), scoping `selectedPropertyId` storage keys by `${orgId}_${userId}`.
- Navigation items in `src/lib/config/navigation.ts` declare optional `requiredPermission` codes (`room.publish`, `booking.create`, `invoice.issue`, `stock.issue`, `report.export`, `staff.manage`, etc.) and are filtered via `filterNavByPermissions()`.
- **Security Boundary Note:** Mock checks in `tenant-context.ts` are frontend simulation guards only and are NOT a substitute for production backend authentication, server-side RBAC, or database Row-Level Security (PostgreSQL RLS). Full repository-by-repository enforcement remains scheduled for Phase C.

---

## 4. Component Architecture & StayNest V2 Design System

All design tokens live in `src/app/globals.css` (mapped from `staynest-v2-theme.css`) with light-theme-only semantics:
- **Brand & Surface Palette:** Primary `#4138C2`, Primary Hover `#282277`, Midnight `#24204C`, Lilac `#EEECFF`, Lime `#D6F36B` (hero CTA / active dark accent only), Canvas `#F7F6F2`, Surface `#FFFFFF`, Main Ink `#191B32`, Secondary Ink `#5B6074`, Border `#E4E3EA`, Input Border `#85899A`.
- **Typography:** `Plus Jakarta Sans` (`--font-jakarta`) for headings and `Inter` (`--font-inter`) for body via `next/font/google`, with `tabular-nums` (`.staynest-money`) for monetary values and metrics.
- **Responsive Shells:**
  - Desktop (`lg+`): Fixed `256px` Midnight sidebar + sticky topbar + `max-w-[1440px]` fluid workspace.
  - Tablet & Mobile (`<lg`): Slide-over `Drawer` navigation + `72px` + safe-area fixed bottom bar with 4 primary destinations and a "More" trigger.
- **Accessibility & States:** `44px` minimum touch targets, `48px` default form controls, accessible `Dialog` / `Drawer` focus trapping via Radix UI, `StatusBadge` with dot + text label (never color alone), and `prefers-reduced-motion` support.

---

## 5. Public SEO, Metadata & Performance Architecture (Phase 02)

- **Centralized SEO Config (`src/lib/config/seo.ts`):** Resolves `NEXT_PUBLIC_SITE_URL` with safe dev/non-localhost fallbacks and exports `buildPublicMetadata`, `buildNoIndexMetadata`, `serializeJsonLd`, and Schema.org builders.
- **Crawler & Sitemap Endpoints:** `src/app/sitemap.ts` (`/sitemap.xml`) enumerates eligible static public routes alongside valid mock property and room category pages; `src/app/robots.ts` (`/robots.txt`) disallows `/admin`, `/portal`, `/staff`, and `/login` (reinforced by layout-level `noindex, nofollow` metadata).
- **Server-Rendered Homepage & Lazy Dialogs:** `src/app/(public)/page.tsx` renders homepage hero, featured cards, benefits, amenities, and CTA on the server while keeping interactive search/inquiry modals lightweight. Detailed rules are documented in `docs/SEO/SEO_IMPLEMENTATION.md`.
