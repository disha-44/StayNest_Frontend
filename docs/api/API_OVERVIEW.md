# StayNest — Frontend API Contracts Overview (Phase 01)

> **Scope Note:** Phase 01 defines frontend API contracts, DTO shapes, HTTP client abstractions, and error handling rules only. No Next.js API Route Handlers or backend endpoints are implemented in Phase 01.

---

## 1. Base Configuration

Centralized in `src/lib/config/env.ts`:
- `appConfig.apiBaseUrl`: defaults to `/api/v1` (overridable via `NEXT_PUBLIC_API_BASE_URL`).
- `appConfig.dataSourceMode`: `"mock"` (default in Phase 01) or `"api"` (via `NEXT_PUBLIC_DATA_SOURCE`).
- `appConfig.requestTimeoutMs`: `12000` ms default timeout.

No module or UI component hardcodes base URLs.

---

## 2. Standard Response Envelope

Defined in `src/types/api/index.ts`:

### Success Envelope (`ApiSuccessResponse<TData>`)
```json
{
  "success": true,
  "data": {},
  "meta": {
    "source": "mock",
    "timestamp": "2026-12-08T13:15:00.000Z",
    "propertyId": "prop_saltlake_01",
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "totalItems": 4,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  },
  "requestId": "MOCK-M8X1K-9A2B1C"
}
```

### Error Envelope (`ApiErrorResponse`)
```json
{
  "success": false,
  "error": {
    "code": "CONFLICT",
    "status": 409,
    "message": "This record changed while you were editing. Refresh to view the latest state.",
    "fieldErrors": {}
  },
  "requestId": "SN-M8X1K-9A2B1C"
}
```

---

## 3. Request Configuration & Headers

`HttpApiClient` (`src/lib/api/client.ts`) supports `ApiRequestConfig`:
- `X-Request-Id`: automatically generated per request (`generateRequestId()`).
- `X-Property-Id`: attached when `propertyId` is provided for property-scoped calls.
- `Idempotency-Key`: attached when `idempotencyKey` is provided for mutation safety.
- `credentials: "include"` for future HttpOnly cookie sessions.
- Automatic timeout via `AbortController` combined with optional caller `AbortSignal`.

---

## 4. Standardized HTTP Error Handling

Defined in `src/lib/api/errors.ts` (`StayNestApiError`, `createApiErrorDetail`):

| Status | Error Code | Frontend Handling |
|---|---|---|
| `400` | `BAD_REQUEST` | Show human-readable notice in `ErrorState` or toast. |
| `401` | `UNAUTHORIZED` | Prompt re-authentication via `/login`. |
| `403` | `FORBIDDEN` | Display permission-restricted `ErrorState` without leaking data. |
| `404` | `NOT_FOUND` | Display not-found `ErrorState` with navigation back. |
| `409` | `CONFLICT` | Prompt user to refresh stale state (never silently overwrite). |
| `422` | `VALIDATION_ERROR` | Map `error.fieldErrors` onto `FormField` error messages. |
| `429` | `RATE_LIMITED` | Show backoff notice using `retryAfterSeconds` when available. |
| `500` | `INTERNAL_SERVER_ERROR` | Show safe retry message with `requestId` for support tracing. |

---

## 5. Planned Module API Surface (Reference Only)

Aligned with Section 19 of `PG_Management_System_Model_Architecture.md` (to be implemented in Phases 02–09 under `/api/v1`):
- Public / CMS: `/public/properties`, `/public/availability`, `/public/inquiries`
- Auth: `/auth/login`, `/auth/logout`, `/auth/me`
- Owner Masters & Rooms: `/owner/properties`, `/owner/rooms`, `/owner/beds`, `/owner/rate-rules` (Phase 03 `/admin/rooms` consumes `roomCatalogService.listOwnerRooms`, `getOwnerRoomById`, `createOwnerRoom`, `updateOwnerRoom` via `IRoomCatalogRepository` with `409` duplicate `roomNo` conflict & `422` bed allocation guards)
- Owner Booking Lifecycle: `/admin/bookings` consumes `bookingService.listOwnerBookings`, `getOwnerBookingById`, `listPropertyInquiries`, `createOwnerBooking`, `transitionBookingStatus` via `IBookingRepository` enforcing valid transitions, inquiry de-duplication, room/bed allocation checks, and Check-In/Check-Out bed state synchronization
- Owner Resident Management: `/admin/residents` consumes `residentService` (`listOwnerResidents`, `getOwnerResidentById`, `onboardResidentFromBooking`, `saveOwnerResident`, `recordMoveOutNotice`, `transitionResidentStatus`, `listOwnerMoveOutRequests`, `reviewMoveOutRequest`, `listOwnerCheckouts`, `getResidentCheckoutDetail`, `checkResidentCheckoutEligibility`, `initiateOrSaveCheckoutChecklist`, `completeResidentCheckout`, `cancelResidentCheckout`, `listOwnerOnboarding`, `getOnboardingDetail`, `verifyOrLinkOnboardingResident`, `updateOnboardingDocument`, `verifyOnboardingRoomAllocation`, `verifyOnboardingPayment`, `saveOnboardingCheckInChecklist`, `completeOnboardingCheckIn`, `listOwnerRenewals`, `getOwnerRenewalById`, `reviewResidentRenewal`) via `IResidentRepository` enforcing booking onboarding de-duplication, manual vs booking origin separation, bed occupation guards, move-out notice review (`403`/`409`), atomic operational checkout, 7-stage booking-to-resident check-in verification, and atomic stay extension approval (`403`/`409`/`422`/`500` rollback with availability/move-out/stale checks)
- Owner Staff Management: `/admin/staff` consumes `staffService.listOwnerStaff`, `getOwnerStaffById`, `saveOwnerStaff`, `transitionStaffStatus` via `IStaffRepository` enforcing `STAFF_ROLE` Dynamic Master role lookup, unique mobile validation, single-property scoping, and `ACTIVE` / `ON_LEAVE` / `INACTIVE` lifecycle transitions (separate from login accounts and without payroll/attendance)
- Owner Inventory & Stock Ledger: `/admin/inventory` consumes `inventoryService.listOwnerInventory`, `getOwnerInventoryItemById`, `saveOwnerInventoryItem`, `recordStockIn`, `recordStockOut`, `recordStockAdjustment` via `IInventoryRepository` enforcing `INVENTORY_CATEGORY` Dynamic Master lookup, unit-lock consistency, atomic `OPENING` ledger entries, negative-stock prevention (`409`), append-only movements (`OPENING`, `STOCK_IN`, `STOCK_OUT`, `ADJUSTMENT`), and threshold alerts
- Owner Finance & Expenses: `/admin/finance` consumes `financeService.listOwnerFinance`, `recordOwnerPayment`, `saveOwnerExpense` via `IFinanceRepository` enforcing period-bounded income/expense reports, immutable receipts (`409` overpayment/cross-property guards), synchronized booking `paymentStatus` updates, booking-level outstanding calculations, and Paid expense field locking
- Owner Service Requests & Maintenance: `/admin/services` consumes `serviceRequestService.listOwnerServiceRequests`, `getOwnerServiceRequestById`, `createOwnerServiceRequest`, `assignStaff`, `updatePriority`, `transitionStatus`, `addWorkNote` via `IServiceRequestRepository` enforcing `SERVICE_CATEGORY` Dynamic Master lookup, resident-room consistency, `ACTIVE` staff assignment guards, transition rules (`RESOLVED` notes & reopen history preservation), append-only work notes, and `409` immutability on `CLOSED`/`CANCELLED`
- Owner Meals & Meal Plans: `/admin/meals` consumes `mealsService` (`getOwnerMealsWorkspace`, `updatePropertyMealConfig`, `saveMealScheduleEntry`, `saveOwnerMealPlan`, `createOwnerMealSubscription`, `transitionMealSubscription`, `recordMealAttendance`, `listOwnerResidentMealRequests`, `reviewResidentMealRequest`) via `IMealsRepository` enforcing property meal-service enablement, `MEAL_SLOT` Dynamic Master sync, duplicate `(date, slot)` / plan name guards (`409`), overlapping subscription guards (`409`), resident meal request review (`403`/`409`/`422`), public `/menu` sync for `PUBLISHED` entries only, and strict separation of subscriptions vs attendance vs finance/inventory
- Owner Reports & Analytics: `/admin/reports` consumes read-only `reportsService.getOwnerReportsWorkspace` via `IReportsRepository` enforcing valid reporting ranges (`422` if custom end date < start date), property scoping, privacy-safe projections, deposit separation, ledger reconciliation, and CSV/print export without cross-module side effects
- Owner Settings & Configuration: `/admin/settings` consumes `settingsService` (`getOwnerSettingsWorkspace`, `savePropertySettings`, `saveGeneralPreferences`, `saveOperationalSettings`, `saveNotificationPreferences`, `saveDynamicMasterOption`, `deleteDynamicMasterOption`) via `ISettingsRepository`, separating property settings, org-wide Dynamic Masters (immutable codes, reference-safe deactivation, duplicate `409` guards), display/notification preferences, read-only demo account info, and settings audit history
- Owner Website & CMS Management: `/admin/website` consumes `cmsService` (`getOwnerCmsWorkspace`, `saveHomepageDraft`, `savePropertyProfileDraft`, `saveRoomCategoryDraft`, `saveGalleryAsset`, `reorderGalleryAssets`, `setGalleryCoverAsset`, `removeGalleryAsset`, `saveAmenitiesDraft`, `saveSeoDraft`, `publishContent`, `unpublishProperty`, `discardDraftChanges`) via `ICmsRepository`, enforcing Draft vs Published snapshot isolation, approved URL & physical-room privacy checks (`422`), cover uniqueness, SEO controls, and zero mutation across operational ERP modules or Prompt 23 settings
- Resident Self-Service Portal: `/portal`, `/portal/stay`, `/portal/payments`, `/portal/service-requests`, `/portal/meals`, `/portal/notices`, `/portal/profile` consume `residentPortalService` (`getDashboard`, `getStayDetails`, `requestMoveOutNotice`, `getPaymentsWorkspace`, `getServiceRequestsWorkspace`, `getServiceRequestById`, `createServiceRequest`, `addServiceRequestFollowUp`, `getMealsWorkspace`, `submitMealRequest`, `cancelPendingMealRequest`, `getNoticesWorkspace`, `getProfile`, `updateSelfProfile`) via `IResidentPortalRepository` paired with multi-account demo session controls on `authService`, enforcing repository-layer resident/property authorization (`401`/`403`) and strict separation of resident requests from owner-controlled approvals
- Staff Operations: `/staff/tasks`, `/staff/visitors/*`, `/staff/meals/*`
