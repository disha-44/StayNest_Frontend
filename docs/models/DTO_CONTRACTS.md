# StayNest — Frontend DTO & Master Contracts (Phase 01)

All frontend DTOs in `src/types/entities/index.ts` are derived from `PG_Management_System_Model_Architecture.md` without introducing Prisma or MySQL runtime dependencies in Phase 01.

## Core DTOs Implemented

| DTO | Purpose | Source Architecture Concept |
|---|---|---|
| `OrganizationDto` | Operator boundary, currency (`INR`), timezone (`Asia/Kolkata`) | `mst_organizations` |
| `PropertySummaryDto` | Multi-property switcher & public property metadata | `mst_properties` |
| `DynamicMasterOptionDto` | Configurable `ROOM_CATEGORY`, `ROOM_TYPE`, `COOLING_TYPE`, `BED_TYPE`, `AMENITY`, `MEAL_SLOT` | `mst_room_categories`, `mst_room_types`, `mst_cooling_types`, `mst_bed_types`, `mst_amenities`, `mst_meal_slots` |
| `DynamicMasterCategorySummaryDto` | Overview metadata & demo item counts for the 18 configurable ERP master categories | Dynamic master taxonomy |
| `UserSessionDto` | Role, permission codes, assigned properties, active property | `mst_users`, `map_user_roles`, `mst_permissions` |
| `RoomCatalogItemDto` | Public/overview room summary, dynamic labels, rent/deposit, bed availability states | `mst_rooms`, `mst_beds`, `mst_rate_rules` |
| `OwnerPhysicalRoomDto` | Property-scoped physical room record linking Property → Room Category → Room → privacy-safe Beds (`Bed 1`, `Bed 2`) | `mst_rooms`, `mst_room_categories`, `mst_beds` |
| `OwnerRoomInventorySummaryDto` | Derived room (`Published`, `Draft/Unlisted`) & bed allocation aggregates (`Available`, `Occupied`, `Held`, `Blocked`) | Derived bed allocations |
| `OwnerPublicInquiryDto` | Property-scoped public inquiry queue (`INQ-...`) for owner conversion to booking without duplicating inquiries | `trn_public_inquiries` |
| `OwnerBookingDto` | Booking lifecycle record (`PENDING`, `CONFIRMED`, `CHECKED_IN`, `CHECKED_OUT`, `CANCELLED`, `REJECTED`), pricing breakdown, separated `paymentStatus` / `invoiceStatus`, allocation & activity log | `trn_bookings`, `trn_booking_allocations` |
| `OwnerResidentDto` | Resident profile, emergency contact, manual vs booking origin (`BOOKING \| MANUAL`), lifecycle status (`RESERVED \| ACTIVE \| NOTICE_PERIOD \| MOVED_OUT \| CANCELLED \| INACTIVE`), stay allocation & notice tracking | `trn_residents`, `trn_stays` |
| `OwnerStaffMemberDto` | Internal property staff profile, Dynamic Master `STAFF_ROLE`, job title, responsibilities, joining date, employment status (`ACTIVE \| ON_LEAVE \| INACTIVE`), single-property assignment (`propertyId`), session-only activity log | `mst_staff_profiles`, `STAFF_ROLES` |
| `OwnerInventoryItemDto` & `OwnerInventoryTransactionDto` | Property-scoped inventory item (`SKU`, Dynamic Master `INVENTORY_CATEGORY`, unit taxonomy, reorder level, optional unit cost/supplier ref, `ACTIVE \| INACTIVE`, ledger-derived stock status `IN_STOCK \| LOW_STOCK \| OUT_OF_STOCK`) & append-only movement ledger (`OPENING`, `STOCK_IN`, `STOCK_OUT`, `ADJUSTMENT`) | `mst_inventory_items`, `trn_stock_ledger`, `INVENTORY_CATEGORIES` |
| `OwnerPaymentRecordDto` & `OwnerExpenseRecordDto` & `OwnerRentObligationDto` | Owner-entered immutable payment receipts (`PAY-...`), booking-level outstanding rent calculation, and property operating expenses (`PAID \| PENDING`) synced via Dynamic Masters `PAYMENT_MODE`, `PAYMENT_CATEGORY`, `EXPENSE_CATEGORY` | `trn_payments`, `trn_expenses`, `PAYMENT_MODES`, `CHARGE_TYPES` |
| `OwnerServiceRequestDto` & `ServiceRequestActivityEntryDto` | Property-scoped service & maintenance requests (`SR-...`), Dynamic Master `SERVICE_CATEGORY`, privacy-safe resident/room refs, eligible `ACTIVE` staff assignment, overdue computation (`targetResolutionDate`), and append-only audit timeline | `trn_tickets`, `mst_ticket_categories`, `mst_staff_profiles` |
| `OwnerPropertyMealConfigDto`, `OwnerMealScheduleEntryDto`, `OwnerMealPlanDto`, `OwnerMealSubscriptionDto`, `OwnerMealAttendanceDto` | Property-scoped meal enablement, daily/weekly menu schedules (`PUBLISHED \| DRAFT`, Dynamic Master `MEAL_SLOT`), configurable meal plans, privacy-safe resident subscriptions, and explicitly separated dining hall attendance logs | `mst_meal_plans`, `trn_daily_menus`, `trn_meal_subscriptions`, `trn_meal_attendance` |
| `OwnerReportsWorkspaceDto` (`Occupancy`, `BookingsResidents`, `IncomeExpenses`, `Inventory`, `Services`, `Meals`) | Read-only property- and period-scoped analytics derived directly from Rooms, Bookings, Residents, Finance, Inventory, Services, and Meals repositories | Cross-module read models |
| `OwnerPropertySettingsDto`, `OwnerGeneralPreferencesDto`, `OwnerOperationalSettingsDto`, `OwnerNotificationPreferencesDto`, `OwnerDynamicMasterRecordDto`, `OwnerSettingsAuditEntryDto` | Scoped configuration (Property profile & ops vs Org-wide Dynamic Masters vs UI & demo notification preferences), reference counters, and session-recorded change history | `mst_properties`, Dynamic Masters, Settings store |
| `OwnerDashboardSummaryDto` | Occupancy stats, financial totals, attention queue, notifications, revenue trend | Operational aggregates |
| `ResidentPortalSummaryDto` | Upcoming rent invoice, stay details, meals, recent requests | `trn_stays`, `trn_invoices`, `trn_daily_menus`, `trn_tickets` |
| `StaffPortalSummaryDto` | Shift summary and assigned checklist tasks | `trn_staff_rosters`, `trn_cleaning_tasks` |

## Room Concept Separation (Phase 03)

- **Property (`PropertySummaryDto`)**: Business entity (`Sunrise Residency`, `Lakeside Co-Living`).
- **Room Category (`OwnerRoomCategoryOptionDto` / `PublicPropertyRoomCategoryDto`)**: Bookable offering defining occupancy mode (`PER_BED` / `EXCLUSIVE_ROOM`) and reference monthly rent.
- **Physical Room (`OwnerPhysicalRoomDto`)**: Individual room inside a property with `PUBLISHED | DRAFT | UNLISTED` listing status and unique `roomNo` per property.
- **Bed (`OwnerRoomBedDto`)**: Individual bed slot (`AVAILABLE | OCCUPIED | HELD | BLOCKED`) represented with privacy-safe labels (`Bed 1`, `Bed 2`) — resident identities are never exposed in room inventory.

## Resident Lifecycle Separation & Limitations (Phase 03)

- **Booking vs Resident Status**: Confirming a booking (`CONFIRMED`) prepares eligibility but never marks a resident `ACTIVE`. Onboarding a confirmed booking creates a `RESERVED` resident; only booking Check-In transitions the resident to `ACTIVE`, and only completed Check-Out transitions them to `MOVED_OUT` and releases the bed.
- **Move-Out Notice (`NOTICE_PERIOD`)**: Recording a notice captures `noticeDate`, `expectedMoveOutDate`, and optional `noticeReason` while leaving the assigned bed `OCCUPIED` until the stay completes check-out.
- **Privacy Boundary**: Resident mobile numbers, emails, permanent addresses, and emergency contacts remain strictly inside `/admin/residents` and `/admin/bookings` owner routes and are never returned to public endpoints.

## Staff Employment Records & Scope (Phase 03)

- **Single-Property Assignment (`OwnerStaffMemberDto`)**: Aligned with `OwnerPhysicalRoomDto`, `OwnerBookingDto`, and `OwnerResidentDto`, each staff record is scoped to a single assigned property (`propertyId`, `propertyName`, `propertyCode`). Multi-property shared staff assignments, attendance, payroll, and RBAC login permissions remain deferred to later phases.
- **Role Source of Truth**: Staff roles (`PROPERTY_MANAGER`, `RECEPTIONIST`, `HOUSEKEEPING`, `MAINTENANCE`, `SECURITY`, `KITCHEN_STAFF`) come from the `STAFF_ROLE` Dynamic Master group (`mcat_16` `STAFF_ROLES`).
- **Separation from Authentication & Privacy**: Internal staff employment records (`MOCK_OWNER_STAFF` / `runtimeStaff`) are independent from demo login sessions (`MOCK_SESSIONS`). Staff phone numbers and emails are never exposed on public pages or public DTOs.
- **Session Persistence Limitation**: Runtime mutations across Rooms, Bookings, Residents, and Staff persist via `window.sessionStorage` during the active browser session; a fresh browser context or cleared session resets to deterministic seed data.

## Inventory & Append-Only Stock Ledger Rules (Phase 03)

- **Property Scoping**: Each `OwnerInventoryItemDto` and `OwnerInventoryTransactionDto` belongs strictly to a single `propertyId`. Stock-In, Stock-Out, and Adjustments reject cross-property item IDs and inactive items (`409`).
- **Category & Unit Handling**: Categories reuse the `INVENTORY_CATEGORY` Dynamic Master group (`mcat_18` `INVENTORY_CATEGORIES`). Units use the controlled `INVENTORY_UNITS` taxonomy (`Pieces`, `Packs`, `Kilograms`, `Litres`, `Bottles`, `Boxes`), locked once opening/movement transactions exist so historical balances stay unit-consistent.
- **Reconciliation & Status Rules**: Current stock is recomputed cleanly from append-only `OPENING`, `STOCK_IN`, `STOCK_OUT`, and `ADJUSTMENT` transactions (`sum(quantityDelta) === currentStock`). Stock status derives deterministically (`OUT_OF_STOCK` if `0`, `LOW_STOCK` if `> 0 && <= reorderLevel`, `IN_STOCK` if `> reorderLevel`).
- **Deferred Scope**: Automated purchase orders, supplier invoice payments, expense posting, and email notifications are not implemented in Phase 03.

## Finance & Expense Ledger Rules (Phase 03)

- **Owner-Entered Receipts (`OwnerPaymentRecordDto`)**: Payment records reflect receipts manually logged by owners/admins (`PAY-2026-...`), never live gateway charges or bank transfers. Once recorded, payments are immutable; reversals/refund workflows remain deferred.
- **Booking Payment Synchronization**: Recording a payment against an active booking updates only `booking.paymentStatus` (`UNPAID` | `PART_PAID` | `PAID`) and `booking.invoiceStatus` from total recorded receipts (`<= totalPayable`), without modifying `bookingStatus` or resident stay status.
- **Booking-Level Outstanding Dues (`OwnerRentObligationDto`)**: Computed as `max(0, Payable Amount - Valid Recorded Payments)` excluding `CANCELLED`, `REJECTED`, and `REFUNDED` bookings. Recurring monthly rent schedules are not modeled yet, and `OVERDUE` status applies strictly when an explicit past due date exists.
- **Expense Status & Immutability**: Only `PAID` expenses count in `Total Expenses`, `Net Operating Balance`, and paid-expense reports; `PENDING` bills stay excluded until settled. `PAID` expenses lock amount, date, payment mode, and status on edit.
- **Non-Statutory Reporting**: `Net Operating Balance` (`Total Income Collected − Total Paid Expenses`) for the selected reporting period is an operational demo ledger summary, separate from accounting profit, GST compliance, or bank cash balances.

## Service Requests & Maintenance Lifecycle (Phase 03)

- **Category & Relationship Source of Truth**: Categories (`PLUMBING`, `ELECTRICAL`, `ROOM_CLEANING`, `WIFI`, `CARPENTRY`) come from the existing `SERVICE_CATEGORY` Dynamic Master group (`mcat_17` `SERVICE_CATEGORIES`). Resident, physical room, and assigned staff references are strictly property-scoped; staff assignment requires `employmentStatus === "ACTIVE"` in the active property, and selecting both resident and room enforces consistency with the resident's assigned room.
- **Privacy & Unchanged ERP State**: `OwnerServiceRequestDto` exposes only `residentId`, `residentReference`, and `residentName` (never resident phone numbers, emails, permanent addresses, or emergency contacts). Creating, assigning, resolving, closing, or cancelling a request never alters room/bed availability, resident stay status, inventory stock balances, or finance ledgers.
- **Lifecycle, Reopen & Overdue Semantics**: Allowed transitions are `NEW → ASSIGNED | CANCELLED`, `ASSIGNED → IN_PROGRESS | ON_HOLD | CANCELLED`, `IN_PROGRESS → ON_HOLD | RESOLVED | CANCELLED`, `ON_HOLD → ASSIGNED | IN_PROGRESS | CANCELLED`, `RESOLVED → CLOSED | IN_PROGRESS` (reopening preserves prior resolution notes/history in `activityLog`), and terminal immutable states `CLOSED` / `CANCELLED`. `RESOLVED` requires non-empty `resolutionNotes`. `isOverdue` applies strictly when unresolved (`NEW | ASSIGNED | IN_PROGRESS | ON_HOLD`) with a valid `targetResolutionDate < today`.
- **Integration Boundaries**: `/portal` currently displays read-only resident overview summaries without a live resident-submission form, and automated spare-parts inventory consumption from maintenance tickets remains deferred to future phases.

## Meals, Meal Plans, Subscriptions & Attendance (Phase 03)

- **Property Meal Service Toggle (`OwnerPropertyMealConfigDto`)**: Properties may have in-house catering enabled or disabled (`mealsServiceEnabled`). When disabled, `/admin/meals` suppresses menu creation, plans, subscriptions, and attendance logs cleanly without fabricating menus or counts, and `/menu` moves the property out of `propertiesWithMeals`.
- **Dynamic Master Alignment**: Menu schedules and meal plan slot checklists pull active slots (`BREAKFAST`, `LUNCH`, `SNACKS`, `DINNER`) from `MEAL_SLOT` (`MOCK_MASTERS` / `mcat_08` `MEAL_TYPES`), preventing duplicate taxonomy tables. Duplicate `(propertyId, scheduleDate, slotCode)` schedules and duplicate property-scoped plan names return `409 Conflict`.
- **Subscription & Attendance Separation**: Enrolling a resident requires an eligible property-matched resident (`ACTIVE | NOTICE_PERIOD | RESERVED`) and `ACTIVE` property meal plan, enforces `endDate >= startDate`, prevents overlapping `ACTIVE | PAUSED` subscriptions (`409`), and never generates invoices/payments or changes stay/room state. `OwnerMealAttendanceDto` (`PRESENT | SKIPPED | GUEST_MEAL`) is logged explicitly by `(propertyId, attendanceDate, slotCode, residentId)` (with duplicate `409` protection and non-future date check), never inferred automatically from active subscriptions, and never deducts kitchen inventory stock.
- **Public `/menu` Boundary**: `MockPublicContentRepository.getMealMenuContent()` projects only `PUBLISHED` public schedule entries (`slot`, `slotLabel`, `timingLabel`, `itemsSummary`, `dietType`, `dietLabel`) without exposing `DRAFT` items, plan pricing, resident lists, subscriptions, or attendance logs.

## Reports & Analytics Aggregation Rules (Phase 03)

- **Strict Read-Only Composition (`MockReportsRepository`)**: Aggregates data exclusively by invoking existing read methods across Rooms, Bookings, Residents, Finance, Inventory, Services, and Meals repositories for the selected `propertyId`. Reports never duplicate source arrays or mutate operational state.
- **Snapshot vs Period-Filtered Scopes**:
  - *Current Snapshot*: Physical room & bed occupancy (excluding `HELD` and `BLOCKED` beds from `Occupied` counts), deduplicated current resident totals, current inventory item balances & ledger reconciliation, and current active meal plans/subscriptions. Historical daily bed-occupancy snapshots and recurring rent schedules are not modeled in Phase 03.
  - *Period Filtered (`TODAY`, `LAST_7_DAYS`, `LAST_30_DAYS`, `THIS_MONTH`, `PREVIOUS_MONTH`, valid `CUSTOM` with `end >= start`)*: Bookings & public inquiries created in window, Finance collections (`RECORDED` only; separating Rent vs Security Deposits) and `PAID` expenses (`PENDING` excluded), Inventory stock movements (`STOCK_IN`, `STOCK_OUT`, `ADJUSTMENT`), Service Requests reported in window (excluding `RESOLVED`/`CLOSED`/`CANCELLED` from overdue/unresolved), and explicit Meal Attendance logs (never inferred from subscriptions).
- **Privacy & CSV Formula-Injection Protection**: Report tables and CSV downloads (`src/lib/utils/csv.ts` via `sanitizeCsvCell`) omit resident phones, emails, DOB, permanent addresses, and emergency contacts, neutralize leading `=`, `+`, `-`, `@`, `\t`, `\r` formula prefixes, and name files by report category, property code, and date window. Only CSV export and native browser print (`window.print()`) are implemented; PDF/XLSX export remains deferred to future backend generation.

## Settings, Dynamic Masters & Scope Separation (Phase 03)

- **Three Strict Configuration Scopes**:
  - *Property-Specific (`PROPERTY`)*: `OwnerPropertySettingsDto` (`name`, `locality`, `city`, `addressLine`, `contactPhone`, `contactEmail`, `accommodationType`, `shortDescription`, `operatingStatus`, `published`, preserving immutable `propertyId`, `propertyCode`, and `slug`) and `OwnerOperationalSettingsDto` (synchronizing `mealsServiceEnabled` & `mealPolicyNote` directly with `runtimePropertyMealConfigs` — never creating a second meal flag — plus billing day, notice period, visit preference, and service SLA defaults).
  - *Global Organization Taxonomies (`GLOBAL`)*: `runtimeMasters` managed across `MASTER_GROUP_METADATA` while preserving all existing category IDs (`mcat_01..18`) and seed master IDs. Duplicate `code` or case-insensitive `label` within a category return `409 Conflict`, codes remain immutable once created, referenced or seeded masters cannot be physically deleted (`409` — must use safe deactivation via `isActive: false`), and historical module records remain readable because they store captured labels.
  - *Preferences & Demo Controls (`PREFERENCES`)*: `OwnerGeneralPreferencesDto` (UI formatting only; never alters stored INR figures or ISO dates) and `OwnerNotificationPreferencesDto` (browser-session toggles only; never sends emails/SMS/WhatsApp or fakes delivery history).
- **Account & Security Boundary**: Account & Security displays read-only demo session metadata (`MOCK_SESSIONS.owner`) with zero tokens/credentials and explicitly marks password reset, MFA, session revocation, RBAC editing, recovery, and security audit logs as planned backend features.
- **Session Change Audit Trail**: Every settings or master mutation appends an `OwnerSettingsAuditEntryDto` persisted via `window.sessionStorage` (`staynest_demo_runtime_settings_audit_v1`), attributing changes to the demo owner profile.

## Website & CMS Publishing Contracts (Phase 03)

- **Strict Draft vs Published Isolation (`OwnerCmsWorkspaceDto`)**: Both `CmsHomepageContentRecordDto` (global `/`) and property-scoped `CmsPropertyContentRecordDto` store independent `draft` and `published` snapshots plus `publicationStatus` (`DRAFT | PUBLISHED | UNPUBLISHED`) and `hasUnpublishedDraftChanges`. Saving drafts updates ONLY `draft`; public pages (`PublicHomePage`, `PublicPropertyCard`, `/properties/[slug]`, `/properties/[slug]/rooms/[roomCategorySlug]`) read exclusively from `published` records.
- **Immutable Core Identifiers & Settings Boundary**: Property ID (`propertyId`), Property Code (`propertyCode`), URL Slug (`slug`), canonical URLs, and Room Category slugs (`rc.slug`) remain locked in CMS editors. Updating public descriptions or unpublishing a property/room category never overwrites Prompt 23 operational configuration (`runtimePropertySettings`, `runtimeOperationalSettings`, `runtimeMasters`) and never modifies rooms, beds, bookings, residents, finance, inventory, services, or meals records.
- **Gallery Asset Validation & 3-Tier Public Image Order**: `CmsGalleryAssetDto` validates URLs (`isApprovedPublicMediaUrl` allowing `/images/...` or safe `https://` URLs and rejecting `javascript:`, `data:`, and private routes), enforces single primary `isCover` per property, maintains sequential `sortOrder`, requires explicit `isPublicApproved: true` before publishing `ROOM` photos, and resolves room-category images in strict fallback order: **Approved Physical Room Photo (`ROOM`) -> Room Category Photo (`ROOM_CATEGORY`) -> Property Cover/Gallery Fallback (`PROPERTY`)**.
- **SEO & Private Route Guarantees**: `CmsSeoMetadataDto` validates meta titles, descriptions, OG tags, and `noIndex` visibility per listing while private portal routes (`/login`, `/admin`, `/portal`, `/staff`) remain permanently non-indexed.

## Resident Portal & Self-Service Authorization (Phase 04)

- **Authenticated Resident Identity Resolution (`MockResidentPortalRepository`)**: Every resident read and write derives identity exclusively from `runtimeResidentSessionState.activeResidentId` (never from URL query/path params or form payloads). Missing/cleared sessions return `401 Unauthorized`; cancelled/unknown residents or cross-resident/cross-property record queries return `403 Forbidden`. Demo accounts map explicitly to operational residents (`res_1001` Priya Dutta, `res_1003` Shreya Ghosh, `res_1002` Kavita Biswas, `res_2001` Siddharth Sen).
- **Read-Only Protected Entities vs Request Workflows**: Residents cannot mutate room/bed allocations, rent/deposit pricing, booking lifecycles, owner Finance records, meal subscriptions, dining attendance, inventory stock, or staff assignments. Initiating a Move-Out Notice (`ResidentMoveOutRequestDto`) or Meal Subscription change (`ResidentMealRequestDto`) records a `PENDING_OWNER_REVIEW` request without releasing beds or auto-approving subscriptions.
- **Cross-Module Sync & Data Sanitization**: Resident Service Requests write directly into `runtimeServiceRequests` bound to the authenticated `residentId`, `propertyId`, and `assignedRoomId` (`status = "NEW"`, zero staff assignment), visible to Owner/Admin at `/admin/services`. `ResidentServiceRequestDto` strips internal owner/staff work notes and staff IDs. `ResidentProfileDto` omits emergency contacts, KYC documents, and credentials. Payment history mirrors verified `RECORDED` vs `REFUNDED`/`CANCELLED` entries on linked bookings cleanly without fake payment checkouts.
