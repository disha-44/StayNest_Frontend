# StayNest — Frontend Data Flow (Phase 01)

## 1. Layered Dependency Rule

UI components never import raw mock arrays (`src/mock/data/seed.ts`) or call `localStorage` directly. All data access flows through four strict layers:

```text
UI Component (Page / Client View)
   │
   ▼ calls typed methods
Application Service (src/mock/services/portal-services.ts & src/modules/*)
   │
   ▼ depends on interface only
Repository Interface (src/mock/repositories/interfaces.ts)
   │
   ▼ implemented by (Phase 01)           ▼ swapped in later phases
Mock Repository                          Real API Repository (HttpApiClient)
(src/mock/repositories/mock-repositories.ts)   (src/lib/api/client.ts)
```

---

## 2. Standard Response & View State Flow

1. **Request Initiation:** A page or component invokes an application service method (e.g., `portalOverviewService.getOwnerDashboard(propertyId)` or `roomCatalogService.listPublicRooms(filters)`).
2. **Envelope Return:** Every repository returns `Promise<ApiResponse<TData>>` matching the standard contract:
   - Success: `{ success: true, data, meta, requestId }`
   - Error: `{ success: false, error: { code, status, message, fieldErrors?, retryAfterSeconds? }, requestId }`
3. **State Handling in UI:**
   - **Loading:** Renders `CardSkeleton`, `DataTable` skeleton rows, or `LoadingIndicator` with `aria-busy="true"`.
   - **Empty:** Renders `EmptyState` with contextual explanation and recovery CTA (e.g., "Reset filters").
   - **Error:** Renders `ErrorState` showing human-readable messaging, `requestId` reference, and a Retry button without exposing raw stack traces.
   - **Success:** Renders typed DTOs into UI components using centralized formatters (`formatMoney`, `formatDateLabel`, `getStatusPresentation`).

---

## 3. Property Context & Dynamic Master Data Flow

- **Dynamic Masters:** Master options (`ROOM_CATEGORY`, `COOLING_TYPE`, `BED_TYPE`, `AMENITY`, `MEAL_SLOT`, `STAFF_ROLE`, `INVENTORY_CATEGORY`, `SERVICE_CATEGORY`, `PAYMENT_MODE`, `PAYMENT_CATEGORY`, `EXPENSE_CATEGORY`) are managed via `settingsService` (`/admin/settings`) on the shared `runtimeMasters` store and consumed dynamically across `masterService.listMasters(...)` and module repositories (`staffService`, `inventoryService`, `financeService`, `serviceRequestService`, `mealsService`, `reportsService`).
- **Property Scoping:** In the Owner ERP (`/admin`, `/admin/rooms`, `/admin/bookings`, `/admin/residents`, `/admin/staff`, `/admin/inventory`, `/admin/finance`, `/admin/services`, `/admin/meals`, `/admin/reports`, `/admin/settings`, `/admin/website`), `OwnerProvider` manages `selectedPropertyId`. Switching the property in `PortalShell` refreshes scoped repository queries and KPIs while persisting active session changes via `window.sessionStorage` (a fresh session restores deterministic seed data).
- **CMS Publish-to-Public Synchronization:** `MockCmsRepository` persists Draft and Published snapshots in `runtimeCmsHomepage` / `runtimeCmsProperties` (`window.sessionStorage`). `MockPublicContentRepository` and `MockPublicPropertyRepository` project only `PUBLISHED` snapshots to `/`, `/properties`, `/properties/[slug]`, and `/properties/[slug]/rooms/[roomCategorySlug]` so unpublished drafts never leak publicly.
- **Resident Portal Session & Self-Service Flow:** `ResidentPortalProvider` resolves the authenticated demo resident session (`authService.getDemoSession("resident")`) and scoped dashboard summary for all seven `/portal/*` routes. Reads aggregate strictly from `runtimeResidents`, `runtimeBookings`, `runtimePayments`, `runtimeServiceRequests`, `runtimeMealSchedules` (`PUBLISHED` only), `runtimeMealSubscriptions`, `runtimeMealAttendance`, and published CMS property guidelines; writes update `runtimeServiceRequests` (resident-originated tickets), `runtimeResidentMoveOutRequests`, `runtimeResidentMealRequests`, and permitted self-service contact fields persisted in `window.sessionStorage` (resetting cleanly on a new browser session).
- **Owner Request Review Flow:** `/admin/residents` and `/admin/meals` read the same `runtimeResidentMoveOutRequests` and `runtimeResidentMealRequests` session stores via `residentService` and `mealsService`, enforcing property-scoped Owner authorization, transition validation, idempotent decision recording, and instant sync back to Resident Portal without automatic check-out, bed release, payment generation, or attendance fabrication.
- **Operational Move-Out & Atomic Checkout Flow:** `/admin/residents` (`Move-Out & Checkout` tab) reads approved requests and live Finance/Booking/Room state (`runtimeResidentMoveOutRequests`, `runtimeResidents`, `runtimeRooms`, `runtimeBookings`, `runtimePayments`) via `residentService.listOwnerCheckouts` and `completeResidentCheckout`. Completing checkout snapshots affected entities, atomically transitions resident (`NOTICE_PERIOD -> MOVED_OUT`), room bed (`OCCUPIED -> AVAILABLE`), linked booking (`CHECKED_IN -> CHECKED_OUT`), and move-out request (`APPROVED -> PROCESSED`), preserves all historical ledger entries untouched, and projects safe `actualMoveOutDate` and read-only status back to `/portal` and `/portal/stay` while gating new operational requests for moved-out residents.
- **Onboarding & Atomic Check-In Flow:** `/admin/residents` (`Onboarding & Check-In` tab) joins `runtimeBookings`, `runtimeResidents`, `runtimeRooms`, `runtimePayments`, and `runtimeOnboardingRecords` (`window.sessionStorage`). Each onboarding step (`verifyOrLinkOnboardingResident`, `updateOnboardingDocument`, `verifyOnboardingRoomAllocation`, `verifyOnboardingPayment`, `saveOnboardingCheckInChecklist`) persists through `residentService`, reuses any booking-linked `RESERVED` resident without duplication, keeps financial ledgers read-only, atomically transitions resident (`RESERVED -> ACTIVE`), room bed (`HELD/AVAILABLE -> OCCUPIED`), and booking (`CONFIRMED -> CHECKED_IN`) on `completeOnboardingCheckIn`, and surfaces the active stay with `actualCheckInDate` to Resident Portal sessions without leaking internal audit or document review notes.
- **Resident Stay Renewal & Extension Flow:** `/portal/stay` submits extension requests into `runtimeResidentRenewalRequests` via `residentPortalService.submitRenewalRequest` (`cancelPendingRenewalRequest` for withdrawal) without altering dates or ledgers. `/admin/residents` (`Renewals & Extensions` tab) reads the same store via `residentService.listOwnerRenewals`, evaluates extension-window availability against `runtimeBookings` and `runtimeRooms`, checks move-out/checkout blockers in `runtimeResidentMoveOutRequests`, presents read-only tariff estimates, and atomically synchronizes `booking.expectedMoveOutDate` and `resident.expectedMoveOutDate` on approval (`reviewResidentRenewal`) while preserving `ACTIVE` stay status, original check-in date, room/bed allocation, and payment records.
- **Multi-Organization Runtime Store & Storage Versioning (v2):** `booking-inventory-store.ts` isolates organization-level preferences (`runtimeGeneralPreferencesByOrg`, `runtimeNotificationPreferencesByOrg`) and CMS homepage state (`runtimeCmsHomepageByOrg`) by `orgId`, tracks `runtimeOrganizations` and `runtimeOrgMemberships`, persists `runtimeActiveSessionState` (`staynest_demo_active_session_v2`), and runs idempotent schema migration (`staynest_demo_storage_schema_version = "2"`) via `migrateOrHydrateStorage`. Legacy `v1` browser `sessionStorage` data preserves genuine single-tenant Sunrise records during `v1 -> v2` migration, while `v2` hydration fails closed on unsupported schema versions or corrupted session payloads, quarantines records missing valid `orgId` or matching `propertyId` mappings, keeps read helpers pure (zero mutations during reads), propagates storage write failures atomically across affected keys (`persistStoreKeys`), and tracks diagnostics via `getPersistenceHealthStatus()`.
- **Central Tenant Context, Authorization & Session Switching (Phase B–C Milestone 6):** `tenant-context.ts` and all operational/CMS/settings/reporting repositories enforce authenticated caller scope (`resolveCallerContext()`, `requireOwnerOrStaffAccess()`, `requireResidentAccess()`, `requirePlatformAdminAccess()`, `assertSameOrg()`, `assertPropertyAccess()`). `MockAuthSessionRepository` (`listDemoAccounts`, `switchDemoAccount`, `switchDemoResidentSession`, `getActiveDemoSession`, `clearDemoSession`) validates roles (`OWNER_OR_STAFF_ROLES`, excluding `GUEST`), org status, and non-inactive/non-cancelled resident states before mutating state inside `executeWithStoreRollback`, scopes generated references (`BK-`, `PAY-`, `EXP-`, `RES-`, `STF-`, `SR-`, `MSUB-`, etc.) per `orgId` (`generateOrgScopedRef`), namespaces public idempotency keys (`public-contact::`, `public-owner-lead::`), and fails closed (`401`/`403`) on Logout or corrupted/tampered sessions. Real backend APIs must enforce equivalent checks server-side.

---

## 4. Form & Validation Flow

1. Forms use **React Hook Form** paired with **Zod** via `@hookform/resolvers/zod`.
2. Reusable schemas live in `src/lib/validations/common.ts` and module index files.
3. Field errors map directly to `FormField`, which binds `<label htmlFor>` and displays `role="alert"` inline error text while applying `aria-invalid` to the input control.
4. Non-blocking action feedback is delivered via `useToast()` from `ToastProvider`.
