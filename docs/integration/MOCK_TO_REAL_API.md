# StayNest — Mock to Real API Integration Guide

## 1. Purpose

This document explains how to transition StayNest from Phase 01 Mock Repositories to real Next.js Route Handler / backend APIs without rewriting UI components.

---

## 2. Current Architecture Boundary

All UI pages (`src/app/**`) call **Application Services** (`src/mock/services/portal-services.ts`):
- `propertyService`
- `masterService`
- `roomCatalogService`
- `bookingService`
- `residentService`
- `staffService`
- `inventoryService`
- `financeService`
- `portalOverviewService`
- `authService`

Each service delegates exclusively to a **Repository Interface** defined in `src/mock/repositories/interfaces.ts`:
- `IPropertyRepository`
- `IMasterRepository`
- `IRoomCatalogRepository`
- `IBookingRepository`
- `IResidentRepository`
- `IStaffRepository`
- `IInventoryRepository`
- `IFinanceRepository`
- `IPortalOverviewRepository`
- `IAuthSessionRepository`

---

## 3. Migration Steps (Per Module / Phase)

When a backend endpoint `/api/v1/...` is implemented in a future phase:

### Step 1: Implement a Real API Repository
Create an `Api*Repository` implementing the exact same interface using `apiClient` (`src/lib/api/client.ts`):

```ts
import { apiClient } from "@/lib/api/client";
import type { IPropertyRepository } from "@/mock/repositories/interfaces";
import type { ApiResponse, ListQueryParams } from "@/types/api";
import type { PropertySummaryDto } from "@/types/entities";

export class ApiPropertyRepository implements IPropertyRepository {
  listProperties(params?: ListQueryParams): Promise<ApiResponse<PropertySummaryDto[]>> {
    return apiClient.get<PropertySummaryDto[]>("/owner/properties", {
      params: {
        page: params?.page,
        pageSize: params?.pageSize,
        search: params?.search,
      },
    });
  }

  getPropertyById(propertyId: string): Promise<ApiResponse<PropertySummaryDto>> {
    return apiClient.get<PropertySummaryDto>(`/owner/properties/${propertyId}`);
  }
}
```

### Step 2: Switch the Service Binding
In the service registry (`src/mock/services/portal-services.ts` or module-level `service.ts`), select the repository implementation via `appConfig.dataSourceMode`:

```ts
const propertyRepo: IPropertyRepository =
  appConfig.dataSourceMode === "api"
    ? new ApiPropertyRepository()
    : new MockPropertyRepository();
```

### Step 3: Verify Contract Parity
1. Ensure the backend Route Handler returns the exact `ApiSuccessResponse<T>` / `ApiErrorResponse` envelope.
2. Serialize database `BigInt` IDs and `Decimal` amounts into strings or safe JSON DTO numbers per the contract.
3. Verify `401`, `403`, `404`, `409`, `422`, and `429` error responses map cleanly into `ErrorState` and `FormField` without altering UI components.

---

## 4. Rules to Preserve During Migration

- **Never bypass the service layer** with raw `fetch()` calls inside UI components.
- **Never store secrets or session tokens in `localStorage`**; rely on server-issued `HttpOnly` cookies (`credentials: "include"` in `HttpApiClient`).
- **Keep `Idempotency-Key` headers** on booking holds, payments, invoice generation, stock postings, service request mutations, meal schedule/plan/subscription/attendance writes, Owner resident-request review approvals/rejections, stay extension submissions & approvals (`submitRenewalRequest`, `reviewResidentRenewal`), operational onboarding check-ins (`completeOnboardingCheckIn`), and operational move-out checkout completions (`completeResidentCheckout`) backed by database transactions (`BEGIN`/`COMMIT`) covering resident status, stay dates, room/bed allocation/release, and booking lifecycle atomically. In production, real document uploads require signed object-storage URLs, server-side malware/MIME verification, and encrypted KYC access control rather than mock administrative status flags.
- **Keep ERP modules decoupled**: swap `MockServiceRequestRepository` / `MockMealsRepository` / `MockReportsRepository` / `MockSettingsRepository` / `MockCmsRepository` / `MockResidentPortalRepository` with API implementations without changing `ServicesWorkspace` / `MealsWorkspace` / `ReportsWorkspace` / `SettingsWorkspace` / `WebsiteWorkspace` / `Resident*View` UI code. Reports read pre-aggregated SQL/time-series endpoints in production rather than full client pagination; CMS media uploads & CDN invalidation, server-rendered cache revalidation (`revalidateTag`), authentication, session-derived resident RBAC/row-level security checks, payment checkout webhooks & PDF receipt generation, external email/SMS notification delivery, immutable server audit logs, and cross-module background jobs belong strictly to backend services.
- **Multi-Tenant Session & Schema Transition:** Real backend routes must derive tenant context strictly from server-verified sessions (`HttpOnly` cookies / `OrgMembershipDto` / PostgreSQL RLS `app.current_org_id`), never trusting client-supplied `orgId` fields or URL parameters, and generate per-organization/per-sequence identifiers strictly inside DB transactions without silent default-tenant fallbacks. Frontend mock checks in `src/mock/repositories/tenant-context.ts`, atomic storage persistence in `booking-inventory-store.ts`, and repository guards across all Phase C modules mirror these invariants in demo mode, while server-side authentication and PostgreSQL RLS remain mandatory for production security.
