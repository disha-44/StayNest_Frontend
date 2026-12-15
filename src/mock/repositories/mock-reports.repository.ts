import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { getStatusPresentation } from "@/lib/constants/status";
import { isValidCalendarIsoDate } from "@/lib/validations/public-search";
import { resolveReportDateRange } from "@/lib/validations/reports";
import { isServiceRequestUnresolved } from "@/lib/validations/service-request";
import { MOCK_PROPERTIES } from "@/mock/data/seed";
import type { IReportsRepository } from "@/mock/repositories/interfaces";
import { MockBookingRepository } from "@/mock/repositories/mock-booking.repository";
import { MockFinanceRepository } from "@/mock/repositories/mock-finance.repository";
import { MockInventoryRepository } from "@/mock/repositories/mock-inventory.repository";
import { MockMealsRepository } from "@/mock/repositories/mock-meals.repository";
import { MockResidentRepository } from "@/mock/repositories/mock-resident.repository";
import { MockRoomCatalogRepository } from "@/mock/repositories/mock-repositories";
import { MockServiceRequestRepository } from "@/mock/repositories/mock-service-request.repository";
import type { ApiResponse } from "@/types/api";
import type {
  MealSlotCode,
  OwnerBookingsResidentsReportDto,
  OwnerIncomeExpenseReportDto,
  OwnerInventoryReportDto,
  OwnerMealsReportDto,
  OwnerOccupancyReportDto,
  OwnerReportsQueryParams,
  OwnerReportsWorkspaceDto,
  OwnerServicesReportDto,
  ReportBookingRowDto,
  ReportBookingTrendPointDto,
  ReportInventoryCategoryPointDto,
  ReportInventoryReconciliationRowDto,
  ReportMealAttendanceTrendPointDto,
  ReportMealSlotAttendancePointDto,
  ReportPaymentModePointDto,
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

export class MockReportsRepository implements IReportsRepository {
  async getOwnerReportsWorkspace(
    params: OwnerReportsQueryParams,
  ): Promise<ApiResponse<OwnerReportsWorkspaceDto>> {
    const property = MOCK_PROPERTIES.find((p) => p.id === params.propertyId);
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Selected property could not be found.",
        }),
        requestId: generateRequestId("ERR"),
      };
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

    // Fetch read-only aggregates concurrently from authoritative module repositories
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
      roomRepo.listOwnerRooms({ propertyId: property.id, pageSize: 100 }),
      bookingRepo.listOwnerBookings({ propertyId: property.id, pageSize: 100 }),
      bookingRepo.listPropertyInquiries(property.id),
      residentRepo.listOwnerResidents({ propertyId: property.id, pageSize: 100 }),
      financeRepo.listOwnerFinance({
        propertyId: property.id,
        period: "CUSTOM",
        customDateFrom: fromDate,
        customDateTo: toDate,
        paymentDateFrom: fromDate,
        paymentDateTo: toDate,
        expenseDateFrom: fromDate,
        expenseDateTo: toDate,
        pageSize: 100,
      }),
      inventoryRepo.listOwnerInventory({
        propertyId: property.id,
        pageSize: 100,
      }),
      serviceRepo.listOwnerServiceRequests({
        propertyId: property.id,
        reportedDateFrom: fromDate,
        reportedDateTo: toDate,
        pageSize: 100,
      }),
      mealsRepo.getOwnerMealsWorkspace({
        propertyId: property.id,
      }),
    ]);

    if (
      !roomsRes.success ||
      !bookingsRes.success ||
      !inquiriesRes.success ||
      !residentsRes.success ||
      !financeRes.success ||
      !inventoryRes.success ||
      !servicesRes.success ||
      !mealsRes.success
    ) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message: "One or more source modules could not be loaded for reporting.",
        }),
        requestId: generateRequestId("ERR"),
      };
    }

    // -------------------------------------------------------------------------
    // 1. Occupancy & Rooms (strictly bed-state snapshot; Held/Blocked != Occupied)
    // -------------------------------------------------------------------------
    const rawRooms = roomsRes.data.items;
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

    const occupancy: OwnerOccupancyReportDto = {
      scopeLabel: "Current Physical Snapshot",
      snapshotNote:
        "Bed utilization reflects live room & bed states for this property (Held and Blocked beds are excluded from Occupied counts). Historical daily bed occupancy snapshots are not recorded in demo storage.",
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
    const periodBookings = bookingsRes.data.items.filter((b) =>
      isWithinRange(b.createdAtIso, fromDate, toDate),
    );
    const periodInquiries = inquiriesRes.data.filter((inq) =>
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
      residentsRes.data.items.map((res) => [res.id, res]),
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

    const bookingsResidents: OwnerBookingsResidentsReportDto = {
      bookingsScopeLabel: `Bookings & Inquiries Created (${periodLabel})`,
      residentsSnapshotNote:
        "Resident totals show unique current resident profiles alongside move-ins scheduled/completed during the selected period. Cancelled/Rejected bookings are never counted as confirmed occupancy.",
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
    // 3. Income & Expenses (directly reconciled with Finance repository)
    // -------------------------------------------------------------------------
    const fin = financeRes.data;
    const validPayments = fin.payments.filter(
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
      fin.summary.totalIncomeCollected - rentCollected - depositCollected,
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

    const incomeExpenses: OwnerIncomeExpenseReportDto = {
      scopeLabel: `Finance Ledger (${periodLabel})`,
      depositNotice:
        "Security deposits are reported separately from monthly rent collections. Pending expenses and refunded/cancelled bookings remain excluded from Net Operating Balance and Outstanding Rent.",
      totalIncomeCollected: fin.summary.totalIncomeCollected,
      rentCollected,
      depositCollected,
      otherIncomeCollected,
      totalExpensesPaid: fin.summary.totalExpensesPaid,
      pendingExpensesTotal: fin.summary.pendingExpensesTotal,
      pendingExpensesCount: fin.summary.pendingExpensesCount,
      netOperatingBalance: fin.summary.netOperatingBalance,
      outstandingRentTotal: fin.summary.outstandingRentTotal,
      unpaidObligationsCount:
        fin.summary.unpaidObligationsCount + fin.summary.partialObligationsCount,
      monthlySeries: fin.monthlySeries,
      collectionsByMode: Array.from(modeMap.values()),
      incomeByCategory: fin.incomeByCategory,
      expensesByCategory: fin.expensesByCategory,
      paymentRows: fin.payments,
      expenseRows: fin.expenses,
    };

    // -------------------------------------------------------------------------
    // 4. Inventory (Current stock snapshot + period-filtered stock ledger)
    // -------------------------------------------------------------------------
    const invItems = inventoryRes.data.allPropertyItems;
    const allTransactions = inventoryRes.data.transactions;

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
        return {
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
          unitCost: item.unitCost,
        };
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
    const stockInUnitsInPeriod = periodMovements
      .filter((tx) => tx.transactionType === "STOCK_IN" || tx.transactionType === "OPENING")
      .reduce((sum, tx) => sum + tx.quantityDelta, 0);
    const stockOutUnitsInPeriod = periodMovements
      .filter((tx) => tx.transactionType === "STOCK_OUT")
      .reduce((sum, tx) => sum + Math.abs(tx.quantityDelta), 0);
    const adjustmentNetInPeriod = periodMovements
      .filter((tx) => tx.transactionType === "ADJUSTMENT")
      .reduce((sum, tx) => sum + tx.quantityDelta, 0);

    const inventory: OwnerInventoryReportDto = {
      stockSnapshotNote:
        "Stock balances reflect current reconciled item quantities; movements below are filtered by the selected reporting period. Costed inventory valuation is separate from Finance expenses.",
      movementsScopeLabel: `Stock Movements (${periodLabel})`,
      totalItems: inventoryRes.data.summary.totalItems,
      activeItemsCount: inventoryRes.data.summary.activeItemsCount,
      lowStockCount: inventoryRes.data.summary.lowStockCount,
      outOfStockCount: inventoryRes.data.summary.outOfStockCount,
      reconciledItemsCount: reconciliationRows.filter((r) => r.isReconciled).length,
      mismatchedItemsCount: reconciliationRows.filter((r) => !r.isReconciled).length,
      costedStockValue: inventoryRes.data.summary.totalStockValue,
      periodMovementsCount: periodMovements.length,
      stockInUnitsInPeriod,
      stockOutUnitsInPeriod,
      adjustmentNetInPeriod,
      stockByCategory: Array.from(catInvMap.values()),
      reconciliationRows,
      movementRows: periodMovements,
    };

    // -------------------------------------------------------------------------
    // 5. Services & Maintenance (period-filtered by reportedDate)
    // -------------------------------------------------------------------------
    const periodRequests = servicesRes.data.items;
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

    const services: OwnerServicesReportDto = {
      scopeLabel: `Requests Reported (${periodLabel})`,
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
    const ml = mealsRes.data;
    const enabled = ml.config.mealsServiceEnabled;
    const periodSchedules = enabled
      ? ml.schedules.filter((s) =>
          isWithinRange(s.scheduleDate, fromDate, toDate),
        )
      : [];
    const periodAttendance = enabled
      ? ml.attendance.filter((a) =>
          isWithinRange(a.attendanceDate, fromDate, toDate),
        )
      : [];

    const slotOrder: MealSlotCode[] = ["BREAKFAST", "LUNCH", "SNACKS", "DINNER"];
    const slotLabels = new Map(
      ml.slotOptions.map((o) => [o.code, o.label]),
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

    const meals: OwnerMealsReportDto = {
      scopeLabel: `Meals & Attendance (${periodLabel})`,
      mealsServiceEnabled: enabled,
      activePlansCount: enabled ? ml.summary.activePlansCount : 0,
      activeSubscriptionsCount: enabled ? ml.summary.activeSubscriptionsCount : 0,
      pausedSubscriptionsCount: enabled ? ml.summary.pausedSubscriptionsCount : 0,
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
      attendanceRows: periodAttendance,
    };

    return buildSuccess(
      {
        property: cloneData(property),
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
      { propertyId: property.id },
    );
  }
}
