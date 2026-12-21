import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { getStatusPresentation } from "@/lib/constants/status";
import { buildCsvContent, buildSafeReportFilename } from "@/lib/utils/csv";
import { isValidCalendarIsoDate } from "@/lib/validations/public-search";
import { resolveReportDateRange } from "@/lib/validations/reports";
import { isServiceRequestUnresolved } from "@/lib/validations/service-request";
import {
  hydrateRuntimeStore,
  runtimeProperties,
} from "@/mock/repositories/booking-inventory-store";
import type { IReportsRepository } from "@/mock/repositories/interfaces";
import { MockBookingRepository } from "@/mock/repositories/mock-booking.repository";
import { MockFinanceRepository } from "@/mock/repositories/mock-finance.repository";
import { MockInventoryRepository } from "@/mock/repositories/mock-inventory.repository";
import { MockMealsRepository } from "@/mock/repositories/mock-meals.repository";
import { MockResidentRepository } from "@/mock/repositories/mock-resident.repository";
import { MockRoomCatalogRepository } from "@/mock/repositories/mock-repositories";
import { MockServiceRequestRepository } from "@/mock/repositories/mock-service-request.repository";
import {
  hasCallerPermission,
  requireOwnerOrStaffAccess,
  type VerifiedCallerContext,
} from "@/mock/repositories/tenant-context";
import type { ApiResponse } from "@/types/api";
import type { RoleCode } from "@/types/common";
import type {
  ExportOwnerReportCsvInput,
  FinanceCategoryTotalDto,
  MealSlotCode,
  MonthlyFinancePointDto,
  OwnerBookingDto,
  OwnerBookingsResidentsReportDto,
  OwnerFinanceResultDto,
  OwnerIncomeExpenseReportDto,
  OwnerInventoryListResultDto,
  OwnerInventoryReportDto,
  OwnerMealsReportDto,
  OwnerMealsWorkspaceResultDto,
  OwnerOccupancyReportDto,
  OwnerPublicInquiryDto,
  OwnerReportsQueryParams,
  OwnerReportsWorkspaceDto,
  OwnerResidentDto,
  OwnerRoomInventoryResultDto,
  OwnerServiceRequestDto,
  OwnerServicesReportDto,
  PropertySummaryDto,
  ReportBookingRowDto,
  ReportBookingTrendPointDto,
  ReportCsvExportResultDto,
  ReportExpenseRowDto,
  ReportInventoryCategoryPointDto,
  ReportInventoryMovementRowDto,
  ReportInventoryReconciliationRowDto,
  ReportMealAttendanceRowDto,
  ReportMealAttendanceTrendPointDto,
  ReportMealSlotAttendancePointDto,
  ReportPaymentModePointDto,
  ReportPaymentRowDto,
  ReportResidentCategoryPointDto,
  ReportResidentRowDto,
  ReportRoomOccupancyRowDto,
  ReportServiceCategoryPointDto,
  ReportServiceRowDto,
  ReportStatusCountDto,
  RoomCategoryOccupancyPointDto,
} from "@/types/entities";

const roomRepo = new MockRoomCatalogRepository();
const bookingRepo = new MockBookingRepository();
const residentRepo = new MockResidentRepository();
const financeRepo = new MockFinanceRepository();
const inventoryRepo = new MockInventoryRepository();
const serviceRepo = new MockServiceRequestRepository();
const mealsRepo = new MockMealsRepository();

function cloneData<T>(value: T): T {
  return structuredClone(value);
}

function buildSuccess<T>(
  data: T,
  extraMeta?: Record<string, unknown>,
): ApiResponse<T> {
  return {
    success: true,
    data: cloneData(data),
    meta: {
      source: "mock",
      timestamp: new Date().toISOString(),
      ...extraMeta,
    },
    requestId: generateRequestId("RPT"),
  };
}

function extractSafeIsoDate(isoOrDate?: string): string | null {
  if (!isoOrDate || typeof isoOrDate !== "string") return null;
  const candidate = isoOrDate.slice(0, 10);
  return isValidCalendarIsoDate(candidate) ? candidate : null;
}

function isWithinRange(
  isoOrDate: string | undefined,
  fromDate: string,
  toDate: string,
): boolean {
  const clean = extractSafeIsoDate(isoOrDate);
  if (!clean) return false;
  return clean >= fromDate && clean <= toDate;
}

function formatShortDateLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  return dt.toLocaleString("en-US", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });
}

const INVENTORY_REPORT_ROLES: ReadonlySet<RoleCode> = new Set([
  "ORG_OWNER",
  "ORG_ADMIN",
  "PROPERTY_MANAGER",
  "STOREKEEPER",
]);

const SERVICE_REPORT_ROLES: ReadonlySet<RoleCode> = new Set([
  "ORG_OWNER",
  "ORG_ADMIN",
  "PROPERTY_MANAGER",
  "RECEPTIONIST",
  "HOUSEKEEPING",
  "SECURITY",
]);

const MEAL_REPORT_ROLES: ReadonlySet<RoleCode> = new Set([
  "ORG_OWNER",
  "ORG_ADMIN",
  "PROPERTY_MANAGER",
  "KITCHEN_STAFF",
]);

async function fetchAllBookingsForProperty(
  propertyId: string,
): Promise<ApiResponse<OwnerBookingDto[]>> {
  const byId = new Map<string, OwnerBookingDto>();
  let page = 1;
  let lastRequestId = generateRequestId("RPT");

  while (true) {
    const res = await bookingRepo.listOwnerBookings({
      propertyId,
      page,
      pageSize: 20,
    });
    if (!res.success) return res;
    lastRequestId = res.requestId;
    for (const item of res.data.items) {
      byId.set(item.id, item);
    }
    if (!res.meta?.pagination?.hasNextPage) break;
    page += 1;
    if (page > 200) break;
  }

  return {
    success: true,
    data: Array.from(byId.values()),
    meta: {
      source: "mock",
      timestamp: new Date().toISOString(),
    },
    requestId: lastRequestId,
  };
}

async function fetchAllResidentsForProperty(
  propertyId: string,
): Promise<ApiResponse<OwnerResidentDto[]>> {
  const byId = new Map<string, OwnerResidentDto>();
  let page = 1;
  let lastRequestId = generateRequestId("RPT");

  while (true) {
    const res = await residentRepo.listOwnerResidents({
      propertyId,
      page,
      pageSize: 24,
    });
    if (!res.success) return res;
    lastRequestId = res.requestId;
    for (const item of res.data.items) {
      byId.set(item.id, item);
    }
    if (!res.meta?.pagination?.hasNextPage) break;
    page += 1;
    if (page > 200) break;
  }

  return {
    success: true,
    data: Array.from(byId.values()),
    meta: {
      source: "mock",
      timestamp: new Date().toISOString(),
    },
    requestId: lastRequestId,
  };
}

async function fetchAllFinanceForProperty(
  propertyId: string,
  fromDate: string,
  toDate: string,
): Promise<ApiResponse<OwnerFinanceResultDto>> {
  const firstRes = await financeRepo.listOwnerFinance({
    propertyId,
    period: "CUSTOM",
    customDateFrom: fromDate,
    customDateTo: toDate,
    paymentDateFrom: fromDate,
    paymentDateTo: toDate,
    expenseDateFrom: fromDate,
    expenseDateTo: toDate,
    paymentPage: 1,
    expensePage: 1,
    pageSize: 24,
  });
  if (!firstRes.success) return firstRes;

  const payMap = new Map(firstRes.data.payments.map((p) => [p.id, p]));
  const expMap = new Map(firstRes.data.expenses.map((e) => [e.id, e]));
  const maxPages = Math.min(
    200,
    Math.max(
      firstRes.data.paymentPagination.totalPages,
      firstRes.data.expensePagination.totalPages,
    ),
  );

  for (let p = 2; p <= maxPages; p++) {
    const nextRes = await financeRepo.listOwnerFinance({
      propertyId,
      period: "CUSTOM",
      customDateFrom: fromDate,
      customDateTo: toDate,
      paymentDateFrom: fromDate,
      paymentDateTo: toDate,
      expenseDateFrom: fromDate,
      expenseDateTo: toDate,
      paymentPage: Math.min(p, firstRes.data.paymentPagination.totalPages),
      expensePage: Math.min(p, firstRes.data.expensePagination.totalPages),
      pageSize: 24,
    });
    if (!nextRes.success) return nextRes;
    for (const pay of nextRes.data.payments) {
      payMap.set(pay.id, pay);
    }
    for (const exp of nextRes.data.expenses) {
      expMap.set(exp.id, exp);
    }
  }

  return {
    ...firstRes,
    data: {
      ...firstRes.data,
      payments: Array.from(payMap.values()),
      expenses: Array.from(expMap.values()),
    },
  };
}

async function fetchAllServicesForProperty(
  propertyId: string,
  fromDate: string,
  toDate: string,
): Promise<ApiResponse<OwnerServiceRequestDto[]>> {
  const byId = new Map<string, OwnerServiceRequestDto>();
  let page = 1;
  let lastRequestId = generateRequestId("RPT");

  while (true) {
    const res = await serviceRepo.listOwnerServiceRequests({
      propertyId,
      reportedDateFrom: fromDate,
      reportedDateTo: toDate,
      page,
      pageSize: 50,
    });
    if (!res.success) return res;
    lastRequestId = res.requestId;
    for (const item of res.data.items) {
      byId.set(item.id, item);
    }
    if (!res.meta?.pagination?.hasNextPage) break;
    page += 1;
    if (page > 200) break;
  }

  return {
    success: true,
    data: Array.from(byId.values()),
    meta: {
      source: "mock",
      timestamp: new Date().toISOString(),
    },
    requestId: lastRequestId,
  };
}

function mergeMonthlySeries(
  seriesList: MonthlyFinancePointDto[][],
): MonthlyFinancePointDto[] {
  const byMonth = new Map<string, MonthlyFinancePointDto>();
  for (const list of seriesList) {
    for (const pt of list) {
      const existing = byMonth.get(pt.monthKey);
      if (!existing) {
        byMonth.set(pt.monthKey, { ...pt });
      } else {
        existing.income += pt.income;
        existing.expenses += pt.expenses;
        existing.netBalance += pt.netBalance;
      }
    }
  }
  return Array.from(byMonth.values());
}

function mergeCategoryTotals(
  lists: FinanceCategoryTotalDto[][],
): FinanceCategoryTotalDto[] {
  const byCode = new Map<string, FinanceCategoryTotalDto>();
  for (const list of lists) {
    for (const cat of list) {
      const existing = byCode.get(cat.categoryCode);
      if (!existing) {
        byCode.set(cat.categoryCode, { ...cat });
      } else {
        existing.totalAmount += cat.totalAmount;
        existing.recordCount += cat.recordCount;
      }
    }
  }
  return Array.from(byCode.values()).sort(
    (a, b) => b.totalAmount - a.totalAmount,
  );
}

export class MockReportsRepository implements IReportsRepository {
  async getOwnerReportsWorkspace(
    params: OwnerReportsQueryParams,
  ): Promise<ApiResponse<OwnerReportsWorkspaceDto>> {
    hydrateRuntimeStore();

    const rawParams = params as OwnerReportsQueryParams & { orgId?: unknown };
    if (rawParams.orgId !== undefined) {
      // Pre-authorize caller first to verify orgId mismatch safely
      const preAccess = requireOwnerOrStaffAccess({
        requiredPermission: "report.export",
      });
      if (!preAccess.ok) {
        return {
          success: false,
          error: createApiErrorDetail(preAccess.status, {
            message: preAccess.message,
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      if (rawParams.orgId !== preAccess.data.caller.orgId) {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message:
              "Access denied: tampered organization scope is not permitted for reporting.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
    }

    const cleanPropertyId = params.propertyId?.trim();
    if (!cleanPropertyId) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Target propertyId is required for reporting.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const isOrgWide = cleanPropertyId === "ALL";
    let caller: VerifiedCallerContext;
    let targetProperties: PropertySummaryDto[];
    let reportProperty: PropertySummaryDto;

    if (isOrgWide) {
      const access = requireOwnerOrStaffAccess({
        requiredPermission: "report.export",
      });
      if (!access.ok) {
        return {
          success: false,
          error: createApiErrorDetail(access.status, {
            message: access.message,
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      caller = access.data.caller;
      if (caller.propertyScopeMode !== "ALL_ORG_PROPERTIES") {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message:
              "Organization-wide reports are restricted to callers with all-property access.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }

      targetProperties = runtimeProperties.filter(
        (p) => p.orgId === caller.orgId && p.status === "ACTIVE",
      );
      if (targetProperties.length === 0) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message:
              "No active properties found in your organization for reporting.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }

      const totalRooms = targetProperties.reduce((s, p) => s + p.totalRooms, 0);
      const totalBeds = targetProperties.reduce((s, p) => s + p.totalBeds, 0);
      const availableBeds = targetProperties.reduce(
        (s, p) => s + p.availableBeds,
        0,
      );
      reportProperty = {
        ...cloneData(targetProperties[0]),
        id: "ALL",
        name: `${caller.orgName} (All Active Properties)`,
        code: "ALL-ACTIVE",
        slug: "all-active-properties",
        totalRooms,
        totalBeds,
        availableBeds,
      };
    } else {
      const access = requireOwnerOrStaffAccess({
        propertyId: cleanPropertyId,
        requiredPermission: "report.export",
      });
      if (!access.ok || !access.data.property) {
        return {
          success: false,
          error: createApiErrorDetail(access.ok ? 403 : access.status, {
            message: access.ok
              ? "Unable to verify authorized property context."
              : access.message,
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      caller = access.data.caller;
      targetProperties = [access.data.property];
      reportProperty = access.data.property;
    }

    const resolvedRange = resolveReportDateRange(
      params.period ?? "THIS_MONTH",
      params.customDateFrom,
      params.customDateTo,
    );
    if (!resolvedRange.ok) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: resolvedRange.error,
          fieldErrors: resolvedRange.fieldErrors,
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    const { key: periodKey, label: periodLabel, fromDate, toDate } = resolvedRange;

    // Granular section permission flags
    const canViewOccupancy = hasCallerPermission(caller, "room.publish");
    const canViewBookings = hasCallerPermission(caller, "booking.create");
    const canViewResidents = hasCallerPermission(caller, "stay.checkin");
    const canViewFinance = hasCallerPermission(caller, "invoice.issue");
    const canViewInventory =
      hasCallerPermission(caller, "stock.issue") &&
      INVENTORY_REPORT_ROLES.has(caller.role);
    const canViewInventoryCosts =
      hasCallerPermission(caller, "invoice.issue") ||
      hasCallerPermission(caller, "property.manage") ||
      caller.role === "ORG_OWNER" ||
      caller.role === "ORG_ADMIN";
    const canViewServices =
      hasCallerPermission(caller, "workorder.assign") &&
      SERVICE_REPORT_ROLES.has(caller.role);
    const canViewMeals =
      MEAL_REPORT_ROLES.has(caller.role) &&
      (caller.role === "KITCHEN_STAFF" ||
        hasCallerPermission(caller, "property.manage") ||
        hasCallerPermission(caller, "stay.checkin"));

    // Fetch ONLY authorized read-only aggregates concurrently with complete multi-page fetching
    type PropertyBundle = {
      roomsRes: ApiResponse<OwnerRoomInventoryResultDto> | null;
      bookingsRes: ApiResponse<OwnerBookingDto[]> | null;
      inquiriesRes: ApiResponse<OwnerPublicInquiryDto[]> | null;
      residentsRes: ApiResponse<OwnerResidentDto[]> | null;
      financeRes: ApiResponse<OwnerFinanceResultDto> | null;
      inventoryRes: ApiResponse<OwnerInventoryListResultDto> | null;
      servicesRes: ApiResponse<OwnerServiceRequestDto[]> | null;
      mealsRes: ApiResponse<OwnerMealsWorkspaceResultDto> | null;
    };

    const perPropertyResults: PropertyBundle[] = await Promise.all(
      targetProperties.map(async (prop) => {
        const [
          roomsRes,
          bookingsRes,
          inquiriesRes,
          residentsRes,
          financeRes,
          inventoryRes,
          servicesRes,
          mealsRes,
        ] = await Promise.all([
          canViewOccupancy
            ? roomRepo.listOwnerRooms({ propertyId: prop.id, pageSize: 100 })
            : Promise.resolve(null),
          canViewBookings
            ? fetchAllBookingsForProperty(prop.id)
            : Promise.resolve(null),
          canViewBookings
            ? bookingRepo.listPropertyInquiries(prop.id)
            : Promise.resolve(null),
          canViewResidents
            ? fetchAllResidentsForProperty(prop.id)
            : Promise.resolve(null),
          canViewFinance
            ? fetchAllFinanceForProperty(prop.id, fromDate, toDate)
            : Promise.resolve(null),
          canViewInventory
            ? inventoryRepo.listOwnerInventory({
                propertyId: prop.id,
                pageSize: 100,
              })
            : Promise.resolve(null),
          canViewServices
            ? fetchAllServicesForProperty(prop.id, fromDate, toDate)
            : Promise.resolve(null),
          canViewMeals
            ? mealsRepo.getOwnerMealsWorkspace({ propertyId: prop.id })
            : Promise.resolve(null),
        ]);
        return {
          roomsRes,
          bookingsRes,
          inquiriesRes,
          residentsRes,
          financeRes,
          inventoryRes,
          servicesRes,
          mealsRes,
        };
      }),
    );

    let occupancyRestricted = !canViewOccupancy;
    let bookingsRestricted = !canViewBookings;
    let residentsRestricted = !canViewResidents;
    let incomeExpensesRestricted = !canViewFinance;
    let inventoryRestricted = !canViewInventory;
    let servicesRestricted = !canViewServices;
    let mealsRestricted = !canViewMeals;

    for (const bundle of perPropertyResults) {
      const domainChecks: Array<{
        res: ApiResponse<unknown> | null;
        onForbidden: () => void;
      }> = [
        { res: bundle.roomsRes, onForbidden: () => { occupancyRestricted = true; } },
        { res: bundle.bookingsRes, onForbidden: () => { bookingsRestricted = true; } },
        { res: bundle.inquiriesRes, onForbidden: () => { bookingsRestricted = true; } },
        { res: bundle.residentsRes, onForbidden: () => { residentsRestricted = true; } },
        { res: bundle.financeRes, onForbidden: () => { incomeExpensesRestricted = true; } },
        { res: bundle.inventoryRes, onForbidden: () => { inventoryRestricted = true; } },
        { res: bundle.servicesRes, onForbidden: () => { servicesRestricted = true; } },
        { res: bundle.mealsRes, onForbidden: () => { mealsRestricted = true; } },
      ];

      for (const check of domainChecks) {
        if (!check.res || check.res.success) continue;
        if (check.res.error.status === 403) {
          check.onForbidden();
        } else {
          // Never silently swallow non-403 repository/data errors (401/404/422/500) into zeroed reports
          return {
            success: false,
            error: check.res.error,
            requestId: check.res.requestId,
          };
        }
      }
    }

    // -------------------------------------------------------------------------
    // 1. Occupancy & Rooms (strictly bed-state snapshot; Held/Blocked != Occupied)
    // -------------------------------------------------------------------------
    const rawRooms = occupancyRestricted
      ? []
      : perPropertyResults
          .flatMap((b) => (b.roomsRes?.success ? b.roomsRes.data.items : []))
          .filter((room) => room.orgId === caller.orgId);
    const roomRows: ReportRoomOccupancyRowDto[] = rawRooms.map((room) => {
      const totalBeds = room.beds.length;
      const occupiedBeds = room.beds.filter((b) => b.state === "OCCUPIED").length;
      const availableBeds = room.beds.filter((b) => b.state === "AVAILABLE").length;
      const heldBeds = room.beds.filter((b) => b.state === "HELD").length;
      const blockedBeds = room.beds.filter((b) => b.state === "BLOCKED").length;
      const occupancyPercent =
        totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
      return {
        id: room.id,
        roomNo: room.roomNo,
        floorLabel: room.floorLabel,
        roomCategoryName: room.roomCategoryName,
        sharingLabel: room.sharingLabel,
        coolingLabel: room.coolingLabel,
        listingStatus: room.listingStatus,
        totalBeds,
        occupiedBeds,
        availableBeds,
        heldBeds,
        blockedBeds,
        occupancyPercent,
        monthlyRent: room.monthlyRent,
      };
    });

    const totalBedCapacity = roomRows.reduce((s, r) => s + r.totalBeds, 0);
    const occupiedBeds = roomRows.reduce((s, r) => s + r.occupiedBeds, 0);
    const availableBeds = roomRows.reduce((s, r) => s + r.availableBeds, 0);
    const heldBeds = roomRows.reduce((s, r) => s + r.heldBeds, 0);
    const blockedBeds = roomRows.reduce((s, r) => s + r.blockedBeds, 0);

    const catOccupancyMap = new Map<string, RoomCategoryOccupancyPointDto>();
    for (const row of roomRows) {
      const existing = catOccupancyMap.get(row.roomCategoryName) ?? {
        categoryName: row.roomCategoryName,
        totalRooms: 0,
        totalBeds: 0,
        occupiedBeds: 0,
        availableBeds: 0,
        heldBeds: 0,
        blockedBeds: 0,
        occupancyPercent: 0,
      };
      existing.totalRooms += 1;
      existing.totalBeds += row.totalBeds;
      existing.occupiedBeds += row.occupiedBeds;
      existing.availableBeds += row.availableBeds;
      existing.heldBeds += row.heldBeds;
      existing.blockedBeds += row.blockedBeds;
      existing.occupancyPercent =
        existing.totalBeds > 0
          ? Math.round((existing.occupiedBeds / existing.totalBeds) * 100)
          : 0;
      catOccupancyMap.set(row.roomCategoryName, existing);
    }

    const occupancy: OwnerOccupancyReportDto = occupancyRestricted
      ? {
          scopeLabel: "Current Physical Snapshot — Restricted",
          snapshotNote:
            "Occupancy and room analytics require room management permission (room.publish).",
          isRestricted: true,
          restrictedReason:
            "Occupancy report is restricted for your role (requires room.publish).",
          totalRooms: 0,
          publishedRooms: 0,
          draftOrUnlistedRooms: 0,
          totalBedCapacity: 0,
          occupiedBeds: 0,
          availableBeds: 0,
          heldBeds: 0,
          blockedBeds: 0,
          occupancyPercent: 0,
          byRoomCategory: [],
          roomRows: [],
        }
      : {
          scopeLabel: "Current Physical Snapshot",
          snapshotNote:
            "Bed utilization reflects live room & bed states for this property (Held and Blocked beds are excluded from Occupied counts). Historical daily bed occupancy snapshots are not recorded in demo storage.",
          isRestricted: false,
          totalRooms: roomRows.length,
          publishedRooms: roomRows.filter((r) => r.listingStatus === "PUBLISHED").length,
          draftOrUnlistedRooms: roomRows.filter((r) => r.listingStatus !== "PUBLISHED").length,
          totalBedCapacity,
          occupiedBeds,
          availableBeds,
          heldBeds,
          blockedBeds,
          occupancyPercent:
            totalBedCapacity > 0
              ? Math.round((occupiedBeds / totalBedCapacity) * 100)
              : 0,
          byRoomCategory: Array.from(catOccupancyMap.values()),
          roomRows,
        };

    // -------------------------------------------------------------------------
    // 2. Bookings (created in period) & Residents (deduplicated + privacy-safe)
    // -------------------------------------------------------------------------
    const periodBookings = bookingsRestricted
      ? []
      : perPropertyResults
          .flatMap((b) => (b.bookingsRes?.success ? b.bookingsRes.data : []))
          .filter(
            (b) =>
              b.orgId === caller.orgId &&
              isWithinRange(b.createdAtIso, fromDate, toDate),
          );
    const periodInquiries = bookingsRestricted
      ? []
      : perPropertyResults
          .flatMap((b) => (b.inquiriesRes?.success ? b.inquiriesRes.data : []))
          .filter(
            (inq) =>
              (!inq.orgId || inq.orgId === caller.orgId) &&
              isWithinRange(inq.createdAtIso, fromDate, toDate),
          );

    const bookingStatusCounts = new Map<string, number>();
    for (const b of periodBookings) {
      bookingStatusCounts.set(
        b.bookingStatus,
        (bookingStatusCounts.get(b.bookingStatus) ?? 0) + 1,
      );
    }
    const statusDistribution: ReportStatusCountDto[] = [
      "PENDING",
      "CONFIRMED",
      "CHECKED_IN",
      "CHECKED_OUT",
      "CANCELLED",
      "REJECTED",
    ]
      .map((code) => ({
        code,
        label: getStatusPresentation(code).label,
        count: bookingStatusCounts.get(code) ?? 0,
      }))
      .filter((s) => s.count > 0);

    const trendMap = new Map<string, { bookings: number; inquiries: number }>();
    for (const b of periodBookings) {
      const dt = extractSafeIsoDate(b.createdAtIso);
      if (!dt) continue;
      const entry = trendMap.get(dt) ?? { bookings: 0, inquiries: 0 };
      entry.bookings += 1;
      trendMap.set(dt, entry);
    }
    for (const inq of periodInquiries) {
      const dt = extractSafeIsoDate(inq.createdAtIso);
      if (!dt) continue;
      const entry = trendMap.get(dt) ?? { bookings: 0, inquiries: 0 };
      entry.inquiries += 1;
      trendMap.set(dt, entry);
    }
    const bookingsTrendByDate: ReportBookingTrendPointDto[] = Array.from(
      trendMap.entries(),
    )
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, counts]) => ({
        date,
        label: formatShortDateLabel(date),
        bookingsCreated: counts.bookings,
        inquiriesCreated: counts.inquiries,
      }));

    // Privacy-safe booking rows (NO phone, NO email)
    const bookingRows: ReportBookingRowDto[] = periodBookings.map((b) => ({
      id: b.id,
      bookingReference: b.bookingReference,
      guestName: b.guestName,
      roomCategoryName: b.roomCategoryName,
      moveInDate: b.moveInDate,
      expectedMoveOutDate: b.expectedMoveOutDate,
      bookingStatus: b.bookingStatus,
      paymentStatus: b.paymentStatus,
      monthlyRent: b.pricing.monthlyRent,
      createdDate: extractSafeIsoDate(b.createdAtIso) ?? b.moveInDate,
    }));

    // Deduplicate residents strictly by ID
    const uniqueResidentMap = new Map(
      (residentsRestricted
        ? []
        : perPropertyResults
            .flatMap((b) => (b.residentsRes?.success ? b.residentsRes.data : []))
            .filter((res) => res.orgId === caller.orgId)
      ).map((res) => [res.id, res]),
    );
    const uniqueResidents = Array.from(uniqueResidentMap.values());

    const resCatMap = new Map<string, ReportResidentCategoryPointDto>();
    for (const res of uniqueResidents) {
      if (res.residentStatus === "CANCELLED" || res.residentStatus === "INACTIVE") {
        continue;
      }
      const entry = resCatMap.get(res.roomCategoryName) ?? {
        categoryName: res.roomCategoryName,
        activeCount: 0,
        reservedCount: 0,
        noticeCount: 0,
        totalOperational: 0,
      };
      if (res.residentStatus === "ACTIVE") entry.activeCount += 1;
      if (res.residentStatus === "RESERVED") entry.reservedCount += 1;
      if (res.residentStatus === "NOTICE_PERIOD") entry.noticeCount += 1;
      if (
        res.residentStatus === "ACTIVE" ||
        res.residentStatus === "RESERVED" ||
        res.residentStatus === "NOTICE_PERIOD"
      ) {
        entry.totalOperational += 1;
      }
      resCatMap.set(res.roomCategoryName, entry);
    }

    // Strictly omit phone, email, DOB, permanentAddress, emergencyContact
    const residentRows: ReportResidentRowDto[] = uniqueResidents.map((res) => ({
      id: res.id,
      residentReference: res.residentReference,
      fullName: res.fullName,
      origin: res.origin,
      roomCategoryName: res.roomCategoryName,
      assignedRoomNo: res.assignedRoomNo,
      moveInDate: res.moveInDate,
      expectedMoveOutDate: res.expectedMoveOutDate,
      residentStatus: res.residentStatus,
      sourceBookingReference: res.sourceBookingReference,
    }));

    const bookingsResidentsBothRestricted =
      bookingsRestricted && residentsRestricted;
    const bookingsResidentsRestrictedReason = bookingsResidentsBothRestricted
      ? "Bookings and resident reports are restricted for your role (require booking.create and stay.checkin)."
      : bookingsRestricted
        ? "Bookings portion is restricted for your role (requires booking.create)."
        : residentsRestricted
          ? "Residents portion is restricted for your role (requires stay.checkin)."
          : undefined;

    const bookingsResidents: OwnerBookingsResidentsReportDto = {
      bookingsScopeLabel: bookingsRestricted
        ? `Bookings & Inquiries (${periodLabel}) — Restricted`
        : `Bookings & Inquiries Created (${periodLabel})`,
      residentsSnapshotNote: residentsRestricted
        ? "Resident roster reporting requires stay management permission (stay.checkin)."
        : "Resident totals show unique current resident profiles alongside move-ins scheduled/completed during the selected period. Cancelled/Rejected bookings are never counted as confirmed occupancy.",
      isRestricted: bookingsResidentsBothRestricted,
      restrictedReason: bookingsResidentsRestrictedReason,
      bookingsRestricted,
      residentsRestricted,
      totalBookingsInPeriod: periodBookings.length,
      confirmedBookingsInPeriod: periodBookings.filter(
        (b) => b.bookingStatus === "CONFIRMED",
      ).length,
      checkInsInPeriod: periodBookings.filter(
        (b) => b.bookingStatus === "CHECKED_IN",
      ).length,
      checkOutsInPeriod: periodBookings.filter(
        (b) => b.bookingStatus === "CHECKED_OUT",
      ).length,
      cancelledOrRejectedInPeriod: periodBookings.filter(
        (b) => b.bookingStatus === "CANCELLED" || b.bookingStatus === "REJECTED",
      ).length,
      inquiriesInPeriod: periodInquiries.length,
      convertedInquiriesInPeriod: periodInquiries.filter(
        (i) => i.conversionStatus === "CONVERTED",
      ).length,
      totalUniqueResidents: uniqueResidents.length,
      activeResidents: uniqueResidents.filter(
        (r) => r.residentStatus === "ACTIVE",
      ).length,
      reservedResidents: uniqueResidents.filter(
        (r) => r.residentStatus === "RESERVED",
      ).length,
      noticePeriodResidents: uniqueResidents.filter(
        (r) => r.residentStatus === "NOTICE_PERIOD",
      ).length,
      movedOutResidents: uniqueResidents.filter(
        (r) => r.residentStatus === "MOVED_OUT",
      ).length,
      moveInsInPeriod: uniqueResidents.filter(
        (r) =>
          r.residentStatus !== "CANCELLED" &&
          r.residentStatus !== "INACTIVE" &&
          isWithinRange(r.moveInDate, fromDate, toDate),
      ).length,
      statusDistribution,
      bookingsTrendByDate,
      residentsByCategory: Array.from(resCatMap.values()),
      bookingRows,
      residentRows,
    };

    // -------------------------------------------------------------------------
    // 3. Income & Expenses (directly reconciled with Finance repository;
    //    strictly gated by `invoice.issue` at report-section level)
    // -------------------------------------------------------------------------
    const financePayloads = incomeExpensesRestricted
      ? []
      : perPropertyResults
          .map((b) =>
            b.financeRes && b.financeRes.success ? b.financeRes.data : null,
          )
          .filter((x): x is NonNullable<typeof x> => x !== null);

    const rawPayments = financePayloads
      .flatMap((f) => f.payments)
      .filter((p) => p.orgId === caller.orgId);
    const rawExpenses = financePayloads
      .flatMap((f) => f.expenses)
      .filter((e) => e.orgId === caller.orgId);

    const sanitizedPaymentRows: ReportPaymentRowDto[] = rawPayments.map((p) => ({
      id: p.id,
      paymentReference: p.paymentReference,
      bookingReference: p.bookingReference,
      payerName: p.payerName,
      categoryLabel: p.categoryLabel,
      paymentModeLabel: p.paymentModeLabel,
      amount: p.amount,
      paymentDate: p.paymentDate,
      recordedStatus: p.recordedStatus,
    }));

    const sanitizedExpenseRows: ReportExpenseRowDto[] = rawExpenses.map((e) => ({
      id: e.id,
      expenseReference: e.expenseReference,
      categoryLabel: e.categoryLabel,
      description: e.description,
      amount: e.amount,
      expenseDate: e.expenseDate,
      paymentModeLabel: e.paymentModeLabel,
      expenseStatus: e.expenseStatus,
    }));

    const totalIncomeCollected = financePayloads.reduce(
      (sum, f) => sum + f.summary.totalIncomeCollected,
      0,
    );
    const totalExpensesPaid = financePayloads.reduce(
      (sum, f) => sum + f.summary.totalExpensesPaid,
      0,
    );
    const pendingExpensesTotal = financePayloads.reduce(
      (sum, f) => sum + f.summary.pendingExpensesTotal,
      0,
    );
    const pendingExpensesCount = financePayloads.reduce(
      (sum, f) => sum + f.summary.pendingExpensesCount,
      0,
    );
    const netOperatingBalance = financePayloads.reduce(
      (sum, f) => sum + f.summary.netOperatingBalance,
      0,
    );
    const outstandingRentTotal = financePayloads.reduce(
      (sum, f) => sum + f.summary.outstandingRentTotal,
      0,
    );
    const unpaidAndPartialCount = financePayloads.reduce(
      (sum, f) =>
        sum + f.summary.unpaidObligationsCount + f.summary.partialObligationsCount,
      0,
    );

    const validPayments = rawPayments.filter(
      (p) => p.recordedStatus === "RECORDED",
    );
    const rentCollected = validPayments
      .filter((p) => p.categoryCode === "RENT")
      .reduce((sum, p) => sum + p.amount, 0);
    const depositCollected = validPayments
      .filter((p) => p.categoryCode === "SECURITY_DEPOSIT")
      .reduce((sum, p) => sum + p.amount, 0);
    const otherIncomeCollected = Math.max(
      0,
      totalIncomeCollected - rentCollected - depositCollected,
    );

    const modeMap = new Map<string, ReportPaymentModePointDto>();
    for (const p of validPayments) {
      const existing = modeMap.get(p.paymentModeCode) ?? {
        modeCode: p.paymentModeCode,
        modeLabel: p.paymentModeLabel,
        totalAmount: 0,
        count: 0,
      };
      existing.totalAmount += p.amount;
      existing.count += 1;
      modeMap.set(p.paymentModeCode, existing);
    }

    const incomeExpenses: OwnerIncomeExpenseReportDto = incomeExpensesRestricted
      ? {
          scopeLabel: `Finance Ledger (${periodLabel}) — Restricted`,
          depositNotice:
            "Financial figures, collections, expenses, and ledger exports require Finance permission (invoice.issue).",
          isRestricted: true,
          restrictedReason:
            "Financial reporting is restricted for your role (requires invoice.issue). Operational reports remain accessible for your assigned property scope.",
          totalIncomeCollected: 0,
          rentCollected: 0,
          depositCollected: 0,
          otherIncomeCollected: 0,
          totalExpensesPaid: 0,
          pendingExpensesTotal: 0,
          pendingExpensesCount: 0,
          netOperatingBalance: 0,
          outstandingRentTotal: 0,
          unpaidObligationsCount: 0,
          monthlySeries: [],
          collectionsByMode: [],
          incomeByCategory: [],
          expensesByCategory: [],
          paymentRows: [],
          expenseRows: [],
        }
      : {
          scopeLabel: `Finance Ledger (${periodLabel})`,
          depositNotice:
            "Security deposits are reported separately from monthly rent collections. Pending expenses and refunded/cancelled bookings remain excluded from Net Operating Balance and Outstanding Rent.",
          isRestricted: false,
          totalIncomeCollected,
          rentCollected,
          depositCollected,
          otherIncomeCollected,
          totalExpensesPaid,
          pendingExpensesTotal,
          pendingExpensesCount,
          netOperatingBalance,
          outstandingRentTotal,
          unpaidObligationsCount: unpaidAndPartialCount,
          monthlySeries: mergeMonthlySeries(
            financePayloads.map((f) => f.monthlySeries),
          ),
          collectionsByMode: Array.from(modeMap.values()),
          incomeByCategory: mergeCategoryTotals(
            financePayloads.map((f) => f.incomeByCategory),
          ),
          expensesByCategory: mergeCategoryTotals(
            financePayloads.map((f) => f.expensesByCategory),
          ),
          paymentRows: sanitizedPaymentRows,
          expenseRows: sanitizedExpenseRows,
        };

    // -------------------------------------------------------------------------
    // 4. Inventory (Current stock snapshot + period-filtered stock ledger)
    // -------------------------------------------------------------------------
    const inventoryPayloads = inventoryRestricted
      ? []
      : perPropertyResults
          .map((b) =>
            b.inventoryRes && b.inventoryRes.success ? b.inventoryRes.data : null,
          )
          .filter((x): x is NonNullable<typeof x> => x !== null);
    const invItems = inventoryPayloads
      .flatMap((inv) => inv.allPropertyItems)
      .filter((item) => item.orgId === caller.orgId);
    const allTransactions = inventoryPayloads
      .flatMap((inv) => inv.transactions)
      .filter((tx) => tx.orgId === caller.orgId);

    const ledgerSumByItem = new Map<string, number>();
    for (const tx of allTransactions) {
      ledgerSumByItem.set(
        tx.itemId,
        (ledgerSumByItem.get(tx.itemId) ?? 0) + tx.quantityDelta,
      );
    }

    const reconciliationRows: ReportInventoryReconciliationRowDto[] =
      invItems.map((item) => {
        const ledgerSum = ledgerSumByItem.get(item.id) ?? 0;
        const row: ReportInventoryReconciliationRowDto = {
          id: item.id,
          sku: item.sku,
          name: item.name,
          categoryLabel: item.categoryLabel,
          unitLabel: item.unitLabel,
          currentStock: item.currentStock,
          ledgerSum,
          isReconciled: item.currentStock === ledgerSum,
          reorderLevel: item.reorderLevel,
          stockStatus: item.stockStatus,
        };
        if (canViewInventoryCosts && item.unitCost !== undefined) {
          row.unitCost = item.unitCost;
        }
        return row;
      });

    const catInvMap = new Map<string, ReportInventoryCategoryPointDto>();
    for (const item of invItems) {
      const entry = catInvMap.get(item.categoryCode) ?? {
        categoryCode: item.categoryCode,
        categoryLabel: item.categoryLabel,
        itemCount: 0,
        totalQuantityUnits: 0,
        lowOrOutCount: 0,
      };
      entry.itemCount += 1;
      entry.totalQuantityUnits += item.currentStock;
      if (item.stockStatus === "LOW_STOCK" || item.stockStatus === "OUT_OF_STOCK") {
        entry.lowOrOutCount += 1;
      }
      catInvMap.set(item.categoryCode, entry);
    }

    const periodMovements = allTransactions.filter((tx) =>
      isWithinRange(tx.transactionDate, fromDate, toDate),
    );
    const sanitizedMovementRows: ReportInventoryMovementRowDto[] =
      periodMovements.map((tx) => {
        const row: ReportInventoryMovementRowDto = {
          id: tx.id,
          transactionRef: tx.transactionRef,
          itemId: tx.itemId,
          itemSku: tx.itemSku,
          itemName: tx.itemName,
          unitShortLabel: tx.unitShortLabel,
          transactionType: tx.transactionType,
          quantityDelta: tx.quantityDelta,
          previousBalance: tx.previousBalance,
          resultingBalance: tx.resultingBalance,
          transactionDate: tx.transactionDate,
          purposeLabel: tx.purposeLabel,
        };
        if (canViewInventoryCosts && tx.supplierReference) {
          row.supplierReference = tx.supplierReference;
        }
        return row;
      });
    const stockInUnitsInPeriod = periodMovements
      .filter((tx) => tx.transactionType === "STOCK_IN" || tx.transactionType === "OPENING")
      .reduce((sum, tx) => sum + tx.quantityDelta, 0);
    const stockOutUnitsInPeriod = periodMovements
      .filter((tx) => tx.transactionType === "STOCK_OUT")
      .reduce((sum, tx) => sum + Math.abs(tx.quantityDelta), 0);
    const adjustmentNetInPeriod = periodMovements
      .filter((tx) => tx.transactionType === "ADJUSTMENT")
      .reduce((sum, tx) => sum + tx.quantityDelta, 0);

    const costedSummaries = canViewInventoryCosts
      ? inventoryPayloads
          .map((inv) => inv.summary.totalStockValue)
          .filter((val): val is number => val !== null)
      : [];
    const aggregatedStockValue =
      canViewInventoryCosts && costedSummaries.length > 0
        ? costedSummaries.reduce((sum, val) => sum + val, 0)
        : null;

    const inventory: OwnerInventoryReportDto = inventoryRestricted
      ? {
          stockSnapshotNote:
            "Inventory analytics require stock permission (stock.issue).",
          movementsScopeLabel: `Stock Movements (${periodLabel}) — Restricted`,
          isRestricted: true,
          restrictedReason:
            "Inventory report is restricted for your role (requires stock.issue).",
          hasCostAccess: false,
          totalItems: 0,
          activeItemsCount: 0,
          lowStockCount: 0,
          outOfStockCount: 0,
          reconciledItemsCount: 0,
          mismatchedItemsCount: 0,
          costedStockValue: null,
          periodMovementsCount: 0,
          stockInUnitsInPeriod: 0,
          stockOutUnitsInPeriod: 0,
          adjustmentNetInPeriod: 0,
          stockByCategory: [],
          reconciliationRows: [],
          movementRows: [],
        }
      : {
          stockSnapshotNote:
            "Stock balances reflect current reconciled item quantities; movements below are filtered by the selected reporting period. Costed inventory valuation is separate from Finance expenses.",
          movementsScopeLabel: `Stock Movements (${periodLabel})`,
          isRestricted: false,
          hasCostAccess: canViewInventoryCosts,
          totalItems: inventoryPayloads.reduce(
            (sum, inv) => sum + inv.summary.totalItems,
            0,
          ),
          activeItemsCount: inventoryPayloads.reduce(
            (sum, inv) => sum + inv.summary.activeItemsCount,
            0,
          ),
          lowStockCount: inventoryPayloads.reduce(
            (sum, inv) => sum + inv.summary.lowStockCount,
            0,
          ),
          outOfStockCount: inventoryPayloads.reduce(
            (sum, inv) => sum + inv.summary.outOfStockCount,
            0,
          ),
          reconciledItemsCount: reconciliationRows.filter((r) => r.isReconciled).length,
          mismatchedItemsCount: reconciliationRows.filter((r) => !r.isReconciled).length,
          costedStockValue: aggregatedStockValue,
          periodMovementsCount: periodMovements.length,
          stockInUnitsInPeriod,
          stockOutUnitsInPeriod,
          adjustmentNetInPeriod,
          stockByCategory: Array.from(catInvMap.values()),
          reconciliationRows,
          movementRows: sanitizedMovementRows,
        };

    // -------------------------------------------------------------------------
    // 5. Services & Maintenance (period-filtered by reportedDate)
    // -------------------------------------------------------------------------
    const periodRequests = servicesRestricted
      ? []
      : perPropertyResults
          .flatMap((b) => (b.servicesRes?.success ? b.servicesRes.data : []))
          .filter((req) => req.orgId === caller.orgId);
    const srvCatMap = new Map<string, ReportServiceCategoryPointDto>();
    const srvStatusMap = new Map<string, number>();

    for (const req of periodRequests) {
      srvStatusMap.set(req.status, (srvStatusMap.get(req.status) ?? 0) + 1);
      const entry = srvCatMap.get(req.categoryCode) ?? {
        categoryCode: req.categoryCode,
        categoryLabel: req.categoryLabel,
        total: 0,
        unresolved: 0,
      };
      entry.total += 1;
      if (isServiceRequestUnresolved(req.status)) {
        entry.unresolved += 1;
      }
      srvCatMap.set(req.categoryCode, entry);
    }

    const requestRows: ReportServiceRowDto[] = periodRequests.map((req) => ({
      id: req.id,
      requestReference: req.requestReference,
      title: req.title,
      categoryLabel: req.categoryLabel,
      priority: req.priority,
      status: req.status,
      reportedDate: req.reportedDate,
      targetResolutionDate: req.targetResolutionDate,
      isOverdue: req.isOverdue,
      roomNo: req.roomNo,
      residentName: req.residentName,
      assignedStaffName: req.assignedStaffName,
    }));

    const services: OwnerServicesReportDto = servicesRestricted
      ? {
          scopeLabel: `Requests Reported (${periodLabel}) — Restricted`,
          isRestricted: true,
          restrictedReason:
            "Service & maintenance report is restricted for your role (requires workorder.assign).",
          totalRequestsInPeriod: 0,
          newCount: 0,
          assignedCount: 0,
          inProgressCount: 0,
          onHoldCount: 0,
          resolvedCount: 0,
          closedAndCancelledCount: 0,
          highUrgentUnresolvedCount: 0,
          overdueUnresolvedCount: 0,
          byCategory: [],
          byStatus: [],
          requestRows: [],
        }
      : {
          scopeLabel: `Requests Reported (${periodLabel})`,
          isRestricted: false,
          totalRequestsInPeriod: periodRequests.length,
          newCount: srvStatusMap.get("NEW") ?? 0,
          assignedCount: srvStatusMap.get("ASSIGNED") ?? 0,
          inProgressCount: srvStatusMap.get("IN_PROGRESS") ?? 0,
          onHoldCount: srvStatusMap.get("ON_HOLD") ?? 0,
          resolvedCount: srvStatusMap.get("RESOLVED") ?? 0,
          closedAndCancelledCount:
            (srvStatusMap.get("CLOSED") ?? 0) +
            (srvStatusMap.get("CANCELLED") ?? 0),
          highUrgentUnresolvedCount: periodRequests.filter(
            (r) =>
              isServiceRequestUnresolved(r.status) &&
              (r.priority === "HIGH" || r.priority === "URGENT"),
          ).length,
          overdueUnresolvedCount: periodRequests.filter((r) => r.isOverdue).length,
          byCategory: Array.from(srvCatMap.values()),
          byStatus: [
            "NEW",
            "ASSIGNED",
            "IN_PROGRESS",
            "ON_HOLD",
            "RESOLVED",
            "CLOSED",
            "CANCELLED",
          ]
            .map((code) => ({
              code,
              label: getStatusPresentation(code === "NEW" ? "NEW_REQUEST" : code).label,
              count: srvStatusMap.get(code) ?? 0,
            }))
            .filter((s) => s.count > 0),
          requestRows,
        };

    // -------------------------------------------------------------------------
    // 6. Meals & Dining (Explicit attendance only, respects mealsServiceEnabled)
    // -------------------------------------------------------------------------
    const mealsPayloads = mealsRestricted
      ? []
      : perPropertyResults
          .map((b) =>
            b.mealsRes && b.mealsRes.success ? b.mealsRes.data : null,
          )
          .filter((x): x is NonNullable<typeof x> => x !== null);
    const enabledMealsPayloads = mealsPayloads.filter(
      (ml) => ml.config.mealsServiceEnabled,
    );
    const enabled = enabledMealsPayloads.length > 0;
    const periodSchedules = enabledMealsPayloads.flatMap((ml) =>
      ml.schedules.filter(
        (s) =>
          s.orgId === caller.orgId &&
          isWithinRange(s.scheduleDate, fromDate, toDate),
      ),
    );
    const periodAttendance = enabledMealsPayloads.flatMap((ml) =>
      ml.attendance.filter(
        (a) =>
          a.orgId === caller.orgId &&
          isWithinRange(a.attendanceDate, fromDate, toDate),
      ),
    );
    const sanitizedAttendanceRows: ReportMealAttendanceRowDto[] =
      periodAttendance.map((att) => ({
        id: att.id,
        attendanceReference: att.attendanceReference,
        attendanceDate: att.attendanceDate,
        slotCode: att.slotCode,
        slotLabel: att.slotLabel,
        residentReference: att.residentReference,
        residentName: att.residentName,
        assignedRoomNo: att.assignedRoomNo,
        status: att.status,
        isSubscribed: Boolean(att.subscriptionId),
      }));

    const slotOrder: MealSlotCode[] = ["BREAKFAST", "LUNCH", "SNACKS", "DINNER"];
    const slotLabels = new Map(
      mealsPayloads.flatMap((ml) => ml.slotOptions).map((o) => [o.code, o.label]),
    );
    const attendanceBySlot: ReportMealSlotAttendancePointDto[] = slotOrder.map(
      (slotCode) => {
        const rows = periodAttendance.filter((a) => a.slotCode === slotCode);
        return {
          slotCode,
          slotLabel: slotLabels.get(slotCode) ?? slotCode,
          presentCount: rows.filter((a) => a.status === "PRESENT").length,
          skippedCount: rows.filter((a) => a.status === "SKIPPED").length,
          guestMealCount: rows.filter((a) => a.status === "GUEST_MEAL").length,
          totalLogged: rows.length,
        };
      },
    );

    const mealTrendMap = new Map<
      string,
      { present: number; skipped: number; guestMeal: number }
    >();
    for (const att of periodAttendance) {
      const entry = mealTrendMap.get(att.attendanceDate) ?? {
        present: 0,
        skipped: 0,
        guestMeal: 0,
      };
      if (att.status === "PRESENT") entry.present += 1;
      else if (att.status === "SKIPPED") entry.skipped += 1;
      else if (att.status === "GUEST_MEAL") entry.guestMeal += 1;
      mealTrendMap.set(att.attendanceDate, entry);
    }
    const attendanceTrendByDate: ReportMealAttendanceTrendPointDto[] = Array.from(
      mealTrendMap.entries(),
    )
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, counts]) => ({
        date,
        label: formatShortDateLabel(date),
        ...counts,
      }));

    const meals: OwnerMealsReportDto = mealsRestricted
      ? {
          scopeLabel: `Meals & Attendance (${periodLabel}) — Restricted`,
          isRestricted: true,
          restrictedReason:
            "Meals & dining report is restricted for your role (requires stay.checkin, property.manage, or Kitchen Staff access).",
          mealsServiceEnabled: false,
          activePlansCount: 0,
          activeSubscriptionsCount: 0,
          pausedSubscriptionsCount: 0,
          scheduledMealsInPeriod: 0,
          publishedMealsInPeriod: 0,
          draftMealsInPeriod: 0,
          attendanceTotalInPeriod: 0,
          presentCountInPeriod: 0,
          skippedCountInPeriod: 0,
          guestMealCountInPeriod: 0,
          attendanceBySlot: [],
          attendanceTrendByDate: [],
          attendanceRows: [],
        }
      : {
          scopeLabel: `Meals & Attendance (${periodLabel})`,
          isRestricted: false,
          mealsServiceEnabled: enabled,
          activePlansCount: enabledMealsPayloads.reduce(
            (sum, ml) => sum + ml.summary.activePlansCount,
            0,
          ),
          activeSubscriptionsCount: enabledMealsPayloads.reduce(
            (sum, ml) => sum + ml.summary.activeSubscriptionsCount,
            0,
          ),
          pausedSubscriptionsCount: enabledMealsPayloads.reduce(
            (sum, ml) => sum + ml.summary.pausedSubscriptionsCount,
            0,
          ),
          scheduledMealsInPeriod: periodSchedules.length,
          publishedMealsInPeriod: periodSchedules.filter(
            (s) => s.publishStatus === "PUBLISHED",
          ).length,
          draftMealsInPeriod: periodSchedules.filter(
            (s) => s.publishStatus === "DRAFT",
          ).length,
          attendanceTotalInPeriod: periodAttendance.length,
          presentCountInPeriod: periodAttendance.filter(
            (a) => a.status === "PRESENT",
          ).length,
          skippedCountInPeriod: periodAttendance.filter(
            (a) => a.status === "SKIPPED",
          ).length,
          guestMealCountInPeriod: periodAttendance.filter(
            (a) => a.status === "GUEST_MEAL",
          ).length,
          attendanceBySlot,
          attendanceTrendByDate,
          attendanceRows: sanitizedAttendanceRows,
        };

    return buildSuccess(
      {
        property: cloneData(reportProperty),
        period: {
          key: periodKey,
          label: periodLabel,
          fromDate,
          toDate,
        },
        generatedAtIso: new Date().toISOString(),
        occupancy,
        bookingsResidents,
        incomeExpenses,
        inventory,
        services,
        meals,
      },
      { propertyId: reportProperty.id, orgId: caller.orgId },
    );
  }

  async exportOwnerReportCsv(
    input: ExportOwnerReportCsvInput,
  ): Promise<ApiResponse<ReportCsvExportResultDto>> {
    const wsRes = await this.getOwnerReportsWorkspace(input);
    if (!wsRes.success) return wsRes;

    const data = wsRes.data;
    const { property, period: pInfo } = data;
    const category = input.category;
    let headers: string[] = [];
    let rows: Array<Array<string | number | boolean | null | undefined>> = [];
    let slug = "report";

    if (category === "OCCUPANCY") {
      if (data.occupancy.isRestricted) {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message:
              data.occupancy.restrictedReason ??
              "Cannot export restricted occupancy report.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      slug = "occupancy-rooms";
      headers = [
        "Room No",
        "Floor",
        "Room Category",
        "Sharing",
        "Cooling",
        "Listing Status",
        "Total Beds",
        "Occupied Beds",
        "Available Beds",
        "Held Beds",
        "Blocked Beds",
        "Occupancy %",
        "Monthly Rent (INR)",
      ];
      rows = data.occupancy.roomRows.map((r) => [
        r.roomNo,
        r.floorLabel,
        r.roomCategoryName,
        r.sharingLabel,
        r.coolingLabel,
        r.listingStatus,
        r.totalBeds,
        r.occupiedBeds,
        r.availableBeds,
        r.heldBeds,
        r.blockedBeds,
        r.occupancyPercent,
        r.monthlyRent,
      ]);
    } else if (category === "BOOKINGS_RESIDENTS") {
      const subTab = input.bookingsSubTab ?? "bookings";
      if (subTab === "residents") {
        if (
          data.bookingsResidents.isRestricted ||
          data.bookingsResidents.residentsRestricted
        ) {
          return {
            success: false,
            error: createApiErrorDetail(403, {
              message:
                data.bookingsResidents.restrictedReason ??
                "Cannot export restricted resident report.",
            }),
            requestId: generateRequestId("ERR"),
          };
        }
        slug = "residents-snapshot";
        headers = [
          "Resident Reference",
          "Full Name",
          "Origin",
          "Room Category",
          "Assigned Room",
          "Move-In Date",
          "Expected Move-Out",
          "Status",
          "Source Booking",
        ];
        rows = data.bookingsResidents.residentRows.map((r) => [
          r.residentReference,
          r.fullName,
          r.origin,
          r.roomCategoryName,
          r.assignedRoomNo ?? "Unassigned",
          r.moveInDate,
          r.expectedMoveOutDate ?? "",
          r.residentStatus,
          r.sourceBookingReference ?? "",
        ]);
      } else {
        if (
          data.bookingsResidents.isRestricted ||
          data.bookingsResidents.bookingsRestricted
        ) {
          return {
            success: false,
            error: createApiErrorDetail(403, {
              message:
                data.bookingsResidents.restrictedReason ??
                "Cannot export restricted bookings report.",
            }),
            requestId: generateRequestId("ERR"),
          };
        }
        slug = "bookings";
        headers = [
          "Booking Reference",
          "Guest Name",
          "Room Category",
          "Move-In Date",
          "Expected Move-Out",
          "Booking Status",
          "Payment Status",
          "Monthly Rent (INR)",
          "Created Date",
        ];
        rows = data.bookingsResidents.bookingRows.map((b) => [
          b.bookingReference,
          b.guestName,
          b.roomCategoryName,
          b.moveInDate,
          b.expectedMoveOutDate ?? "",
          b.bookingStatus,
          b.paymentStatus,
          b.monthlyRent,
          b.createdDate,
        ]);
      }
    } else if (category === "INCOME_EXPENSES") {
      if (data.incomeExpenses.isRestricted) {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message:
              data.incomeExpenses.restrictedReason ??
              "Cannot export restricted financial report.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      const finSub = input.financeSubTab ?? "payments";
      if (finSub === "expenses") {
        slug = "expenses";
        headers = [
          "Expense Ref",
          "Expense Date",
          "Description",
          "Category",
          "Status",
          "Payment Mode",
          "Amount (INR)",
        ];
        rows = data.incomeExpenses.expenseRows.map((exp) => [
          exp.expenseReference,
          exp.expenseDate,
          exp.description,
          exp.categoryLabel,
          exp.expenseStatus,
          exp.paymentModeLabel ?? "",
          exp.amount,
        ]);
      } else {
        slug = "payments-collected";
        headers = [
          "Receipt Ref",
          "Payment Date",
          "Payer Name",
          "Category",
          "Payment Mode",
          "Amount (INR)",
          "Recorded Status",
          "Linked Booking",
        ];
        rows = data.incomeExpenses.paymentRows.map((pay) => [
          pay.paymentReference,
          pay.paymentDate,
          pay.payerName,
          pay.categoryLabel,
          pay.paymentModeLabel,
          pay.amount,
          pay.recordedStatus,
          pay.bookingReference ?? "",
        ]);
      }
    } else if (category === "INVENTORY") {
      if (data.inventory.isRestricted) {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message:
              data.inventory.restrictedReason ??
              "Cannot export restricted inventory report.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      slug = "inventory-reconciliation";
      headers = [
        "SKU",
        "Item Name",
        "Category",
        "Unit",
        "Current Stock",
        "Ledger Sum",
        "Reconciled",
        "Reorder Level",
        "Stock Status",
        ...(data.inventory.hasCostAccess ? ["Unit Cost (INR)"] : []),
      ];
      rows = data.inventory.reconciliationRows.map((it) => [
        it.sku,
        it.name,
        it.categoryLabel,
        it.unitLabel,
        it.currentStock,
        it.ledgerSum,
        it.isReconciled ? "YES" : "MISMATCH",
        it.reorderLevel,
        it.stockStatus,
        ...(data.inventory.hasCostAccess ? [it.unitCost ?? ""] : []),
      ]);
    } else if (category === "SERVICES") {
      if (data.services.isRestricted) {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message:
              data.services.restrictedReason ??
              "Cannot export restricted service report.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      slug = "service-requests";
      headers = [
        "SR Reference",
        "Title",
        "Category",
        "Priority",
        "Status",
        "Reported Date",
        "Target Date",
        "Overdue",
        "Room",
        "Resident Name",
        "Assigned Staff",
      ];
      rows = data.services.requestRows.map((sr) => [
        sr.requestReference,
        sr.title,
        sr.categoryLabel,
        sr.priority,
        sr.status,
        sr.reportedDate,
        sr.targetResolutionDate ?? "",
        sr.isOverdue ? "YES" : "NO",
        sr.roomNo ?? "Common area",
        sr.residentName ?? "Property-level",
        sr.assignedStaffName ?? "Unassigned",
      ]);
    } else if (category === "MEALS") {
      if (data.meals.isRestricted) {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message:
              data.meals.restrictedReason ??
              "Cannot export restricted meals report.",
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      if (!data.meals.mealsServiceEnabled) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message: `Dining catering is currently disabled for ${property.name}.`,
          }),
          requestId: generateRequestId("ERR"),
        };
      }
      slug = "meal-attendance";
      headers = [
        "Attendance Ref",
        "Date",
        "Meal Slot",
        "Resident Ref",
        "Resident Name",
        "Room",
        "Status",
        "Plan Linked",
      ];
      rows = data.meals.attendanceRows.map((att) => [
        att.attendanceReference,
        att.attendanceDate,
        att.slotLabel,
        att.residentReference,
        att.residentName,
        att.assignedRoomNo ?? "",
        att.status,
        att.isSubscribed ? "Active subscriber" : "Non-subscriber",
      ]);
    }

    const csvContent = buildCsvContent(headers, rows);
    const filename = buildSafeReportFilename(
      slug,
      property.code,
      pInfo.fromDate,
      pInfo.toDate,
    );

    return buildSuccess(
      {
        filename,
        csvContent,
        rowCount: rows.length,
      },
      { propertyId: property.id },
    );
  }
}
