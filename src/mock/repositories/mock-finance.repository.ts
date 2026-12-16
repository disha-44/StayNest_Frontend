import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { resolveReportingPeriodRange } from "@/lib/constants/finance";
import {
  getTodayIsoDate,
  isValidCalendarIsoDate,
} from "@/lib/validations/public-search";
import { MOCK_PROPERTIES } from "@/mock/data/seed";
import {
  hydrateRuntimeStore,
  persistRuntimeBookings,
  persistRuntimeFinance,
  runtimeBookings,
  runtimeExpenses,
  runtimeMasters,
  runtimePayments,
  runtimeResidents,
} from "@/mock/repositories/booking-inventory-store";
import type { IFinanceRepository } from "@/mock/repositories/interfaces";
import type { ApiResponse } from "@/types/api";
import type {
  DynamicMasterOptionDto,
  FinanceCategoryTotalDto,
  MonthlyFinancePointDto,
  ObligationDueStatus,
  OwnerBookingDto,
  OwnerExpenseRecordDto,
  OwnerFinanceQueryParams,
  OwnerFinanceResultDto,
  OwnerPaymentCategoryCode,
  OwnerPaymentModeCode,
  OwnerPaymentRecordDto,
  OwnerRentObligationDto,
  RecordOwnerPaymentInput,
  SaveOwnerExpenseInput,
} from "@/types/entities";

const processedPaymentMutations = new Map<string, OwnerPaymentRecordDto>();
const processedExpenseMutations = new Map<string, OwnerExpenseRecordDto>();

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
    requestId: generateRequestId("FIN"),
  };
}

function getMastersByGroup(
  group: string,
  orgId = "org_sunrise_01",
): DynamicMasterOptionDto[] {
  return runtimeMasters.filter((m) => m.orgId === orgId && m.group === group && m.isActive).sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );
}

function generatePaymentRef(): string {
  const nums = runtimePayments
    .map((p) => {
      const m = p.paymentReference.match(/PAY-\d{4}-(\d+)/);
      return m ? Number(m[1]) : 1000;
    })
    .filter((n) => !Number.isNaN(n));
  let candidate = nums.length > 0 ? Math.max(...nums) + 1 : 2003;
  let ref = `PAY-2026-${candidate}`;
  while (runtimePayments.some((p) => p.paymentReference === ref)) {
    candidate += 1;
    ref = `PAY-2026-${candidate}`;
  }
  return ref;
}

function generateExpenseRef(): string {
  const nums = runtimeExpenses
    .map((e) => {
      const m = e.expenseReference.match(/EXP-\d{4}-(\d+)/);
      return m ? Number(m[1]) : 1000;
    })
    .filter((n) => !Number.isNaN(n));
  let candidate = nums.length > 0 ? Math.max(...nums) + 1 : 2004;
  let ref = `EXP-2026-${candidate}`;
  while (runtimeExpenses.some((e) => e.expenseReference === ref)) {
    candidate += 1;
    ref = `EXP-2026-${candidate}`;
  }
  return ref;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, 1));
  return dt.toLocaleString("en-US", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

function buildBookingObligation(
  booking: OwnerBookingDto,
  propertyPayments: OwnerPaymentRecordDto[],
  todayIso: string,
): OwnerRentObligationDto {
  const linkedPayments = propertyPayments
    .filter(
      (p) => p.bookingId === booking.id && p.recordedStatus === "RECORDED",
    )
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

  const payableAmount = Math.max(0, booking.pricing.totalPayable);
  const paidAmount = linkedPayments.reduce((sum, p) => sum + p.amount, 0);
  const outstandingAmount = Math.max(0, payableAmount - paidAmount);

  const paymentStatus =
    booking.paymentStatus === "REFUNDED"
      ? "REFUNDED"
      : outstandingAmount === 0 && payableAmount > 0
        ? "PAID"
        : paidAmount > 0
          ? "PART_PAID"
          : "UNPAID";

  // Due dates are only evaluated when explicitly supported; bookings without due dates are never marked Overdue.
  const explicitDueDate: string | undefined = (
    booking as OwnerBookingDto & { paymentDueDate?: string }
  ).paymentDueDate;
  let dueStatus: ObligationDueStatus = "NOT_SET";
  if (outstandingAmount === 0) {
    dueStatus = "SETTLED";
  } else if (explicitDueDate) {
    dueStatus = explicitDueDate < todayIso ? "OVERDUE" : "UPCOMING";
  }

  return {
    bookingId: booking.id,
    bookingReference: booking.bookingReference,
    orgId: booking.orgId,
    propertyId: booking.propertyId,
    propertyName: booking.propertyName,
    guestName: booking.guestName,
    roomCategoryName: booking.roomCategoryName,
    assignedRoomLabel: booking.assignedRoomNo
      ? `${booking.assignedRoomNo}${booking.assignedBedLabel ? ` · ${booking.assignedBedLabel}` : ""}`
      : undefined,
    bookingStatus: booking.bookingStatus,
    moveInDate: booking.moveInDate,
    dueDate: explicitDueDate,
    dueStatus,
    payableAmount,
    paidAmount,
    outstandingAmount,
    paymentStatus,
    linkedPaymentCount: linkedPayments.length,
    linkedPayments,
  };
}

export class MockFinanceRepository implements IFinanceRepository {
  async listOwnerFinance(
    params: OwnerFinanceQueryParams,
  ): Promise<ApiResponse<OwnerFinanceResultDto>> {
    hydrateRuntimeStore();

    const property = MOCK_PROPERTIES.find((p) => p.id === params.propertyId);
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: `Property "${params.propertyId}" was not found.`,
        }),
        requestId: generateRequestId("FIN"),
      };
    }

    const todayIso = getTodayIsoDate();
    const period = resolveReportingPeriodRange(
      params.period ?? "THIS_MONTH",
      params.customDateFrom,
      params.customDateTo,
      todayIso,
    );

    const propertyPayments = runtimePayments.filter(
      (p) => p.propertyId === property.id,
    );
    const propertyExpenses = runtimeExpenses.filter(
      (e) => e.propertyId === property.id,
    );

    // Period-scoped financials (only RECORDED payments as income, only PAID expenses as paid expenses)
    const periodRecordedPayments = propertyPayments.filter(
      (p) =>
        p.recordedStatus === "RECORDED" &&
        p.paymentDate >= period.fromDate &&
        p.paymentDate <= period.toDate,
    );
    const periodExpensesAll = propertyExpenses.filter(
      (e) =>
        e.expenseDate >= period.fromDate && e.expenseDate <= period.toDate,
    );
    const periodPaidExpenses = periodExpensesAll.filter(
      (e) => e.expenseStatus === "PAID",
    );
    const periodPendingExpenses = periodExpensesAll.filter(
      (e) => e.expenseStatus === "PENDING",
    );

    const totalIncomeCollected = periodRecordedPayments.reduce(
      (sum, p) => sum + p.amount,
      0,
    );
    const totalExpensesPaid = periodPaidExpenses.reduce(
      (sum, e) => sum + e.amount,
      0,
    );
    const pendingExpensesTotal = periodPendingExpenses.reduce(
      (sum, e) => sum + e.amount,
      0,
    );
    const netOperatingBalance = totalIncomeCollected - totalExpensesPaid;

    // Booking-level Rent Collection & Outstanding Dues (no double counting, excludes Cancelled/Rejected/Refunded)
    const collectibleBookings = runtimeBookings.filter(
      (b) =>
        b.propertyId === property.id &&
        b.bookingStatus !== "CANCELLED" &&
        b.bookingStatus !== "REJECTED" &&
        b.paymentStatus !== "REFUNDED",
    );
    const allObligations = collectibleBookings.map((b) =>
      buildBookingObligation(b, propertyPayments, todayIso),
    );
    const outstandingRentTotal = allObligations.reduce(
      (sum, ob) => sum + ob.outstandingAmount,
      0,
    );
    const unpaidObligationsCount = allObligations.filter(
      (o) => o.paymentStatus === "UNPAID",
    ).length;
    const partialObligationsCount = allObligations.filter(
      (o) => o.paymentStatus === "PART_PAID",
    ).length;
    const overdueObligationsCount = allObligations.filter(
      (o) => o.dueStatus === "OVERDUE",
    ).length;

    const attentionObligations = allObligations
      .filter((o) => o.outstandingAmount > 0)
      .sort((a, b) => b.outstandingAmount - a.outstandingAmount);

    // Filterable obligations view
    let filteredObligations = [...allObligations];
    const obSearch = params.obligationSearch?.trim().toLowerCase();
    if (obSearch) {
      filteredObligations = filteredObligations.filter(
        (o) =>
          o.guestName.toLowerCase().includes(obSearch) ||
          o.bookingReference.toLowerCase().includes(obSearch) ||
          o.roomCategoryName.toLowerCase().includes(obSearch),
      );
    }
    if (params.obligationStatus && params.obligationStatus !== "ALL") {
      filteredObligations = filteredObligations.filter(
        (o) => o.paymentStatus === params.obligationStatus,
      );
    }
    if (
      params.obligationDueStatus &&
      params.obligationDueStatus !== "ALL"
    ) {
      filteredObligations = filteredObligations.filter(
        (o) => o.dueStatus === params.obligationDueStatus,
      );
    }
    const obSort = params.obligationSort ?? "outstanding_desc";
    filteredObligations.sort((a, b) => {
      if (obSort === "outstanding_asc") {
        return a.outstandingAmount - b.outstandingAmount;
      }
      if (obSort === "movein_asc") {
        return a.moveInDate.localeCompare(b.moveInDate);
      }
      return b.outstandingAmount - a.outstandingAmount;
    });

    // Monthly series + Category breakdowns strictly from periodRecordedPayments & periodPaidExpenses
    const monthBucketMap = new Map<
      string,
      { income: number; expenses: number }
    >();
    for (const p of periodRecordedPayments) {
      const mKey = p.paymentDate.slice(0, 7);
      const bucket = monthBucketMap.get(mKey) ?? { income: 0, expenses: 0 };
      bucket.income += p.amount;
      monthBucketMap.set(mKey, bucket);
    }
    for (const e of periodPaidExpenses) {
      const mKey = e.expenseDate.slice(0, 7);
      const bucket = monthBucketMap.get(mKey) ?? { income: 0, expenses: 0 };
      bucket.expenses += e.amount;
      monthBucketMap.set(mKey, bucket);
    }
    const monthlySeries: MonthlyFinancePointDto[] = [...monthBucketMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([monthKey, val]) => ({
        monthKey,
        monthLabel: formatMonthLabel(monthKey),
        income: val.income,
        expenses: val.expenses,
        netBalance: val.income - val.expenses,
      }));

    const incomeCatMap = new Map<string, FinanceCategoryTotalDto>();
    for (const p of periodRecordedPayments) {
      const prev = incomeCatMap.get(p.categoryCode) ?? {
        categoryCode: p.categoryCode,
        categoryLabel: p.categoryLabel,
        totalAmount: 0,
        recordCount: 0,
      };
      prev.totalAmount += p.amount;
      prev.recordCount += 1;
      incomeCatMap.set(p.categoryCode, prev);
    }
    const incomeByCategory = [...incomeCatMap.values()].sort(
      (a, b) => b.totalAmount - a.totalAmount,
    );

    const expenseCatMap = new Map<string, FinanceCategoryTotalDto>();
    for (const e of periodPaidExpenses) {
      const prev = expenseCatMap.get(e.categoryCode) ?? {
        categoryCode: e.categoryCode,
        categoryLabel: e.categoryLabel,
        totalAmount: 0,
        recordCount: 0,
      };
      prev.totalAmount += e.amount;
      prev.recordCount += 1;
      expenseCatMap.set(e.categoryCode, prev);
    }
    const expensesByCategory = [...expenseCatMap.values()].sort(
      (a, b) => b.totalAmount - a.totalAmount,
    );

    // Filterable Payment History
    let filteredPayments = [...propertyPayments];
    const paySearch = params.paymentSearch?.trim().toLowerCase();
    if (paySearch) {
      filteredPayments = filteredPayments.filter(
        (p) =>
          p.paymentReference.toLowerCase().includes(paySearch) ||
          p.payerName.toLowerCase().includes(paySearch) ||
          (p.bookingReference?.toLowerCase().includes(paySearch) ?? false),
      );
    }
    if (params.paymentCategory && params.paymentCategory !== "ALL") {
      filteredPayments = filteredPayments.filter(
        (p) => p.categoryCode === params.paymentCategory,
      );
    }
    if (params.paymentMode && params.paymentMode !== "ALL") {
      filteredPayments = filteredPayments.filter(
        (p) => p.paymentModeCode === params.paymentMode,
      );
    }
    if (
      params.paymentDateFrom &&
      isValidCalendarIsoDate(params.paymentDateFrom.trim())
    ) {
      filteredPayments = filteredPayments.filter(
        (p) => p.paymentDate >= params.paymentDateFrom!.trim(),
      );
    }
    if (
      params.paymentDateTo &&
      isValidCalendarIsoDate(params.paymentDateTo.trim())
    ) {
      filteredPayments = filteredPayments.filter(
        (p) => p.paymentDate <= params.paymentDateTo!.trim(),
      );
    }
    const paySort = params.paymentSort ?? "date_desc";
    filteredPayments.sort((a, b) => {
      if (paySort === "date_asc") return a.paymentDate.localeCompare(b.paymentDate);
      if (paySort === "amount_desc") return b.amount - a.amount;
      if (paySort === "amount_asc") return a.amount - b.amount;
      const d = b.paymentDate.localeCompare(a.paymentDate);
      return d !== 0 ? d : b.createdAtIso.localeCompare(a.createdAtIso);
    });

    const pageSize = Math.max(1, Math.min(24, params.pageSize ?? 4));
    const payTotal = filteredPayments.length;
    const payTotalPages = Math.max(1, Math.ceil(payTotal / pageSize));
    const payPage = Math.max(1, Math.min(payTotalPages, params.paymentPage ?? 1));
    const paginatedPayments = filteredPayments.slice(
      (payPage - 1) * pageSize,
      payPage * pageSize,
    );

    // Filterable Expenses Directory
    let filteredExpenses = [...propertyExpenses];
    const expSearch = params.expenseSearch?.trim().toLowerCase();
    if (expSearch) {
      filteredExpenses = filteredExpenses.filter(
        (e) =>
          e.expenseReference.toLowerCase().includes(expSearch) ||
          e.description.toLowerCase().includes(expSearch) ||
          (e.supplierOrPayee?.toLowerCase().includes(expSearch) ?? false),
      );
    }
    if (params.expenseCategory && params.expenseCategory !== "ALL") {
      filteredExpenses = filteredExpenses.filter(
        (e) => e.categoryCode === params.expenseCategory,
      );
    }
    if (params.expenseStatus && params.expenseStatus !== "ALL") {
      filteredExpenses = filteredExpenses.filter(
        (e) => e.expenseStatus === params.expenseStatus,
      );
    }
    if (
      params.expenseDateFrom &&
      isValidCalendarIsoDate(params.expenseDateFrom.trim())
    ) {
      filteredExpenses = filteredExpenses.filter(
        (e) => e.expenseDate >= params.expenseDateFrom!.trim(),
      );
    }
    if (
      params.expenseDateTo &&
      isValidCalendarIsoDate(params.expenseDateTo.trim())
    ) {
      filteredExpenses = filteredExpenses.filter(
        (e) => e.expenseDate <= params.expenseDateTo!.trim(),
      );
    }
    const expSort = params.expenseSort ?? "date_desc";
    filteredExpenses.sort((a, b) => {
      if (expSort === "date_asc") return a.expenseDate.localeCompare(b.expenseDate);
      if (expSort === "amount_desc") return b.amount - a.amount;
      if (expSort === "amount_asc") return a.amount - b.amount;
      const d = b.expenseDate.localeCompare(a.expenseDate);
      return d !== 0 ? d : b.createdAtIso.localeCompare(a.createdAtIso);
    });

    const expTotal = filteredExpenses.length;
    const expTotalPages = Math.max(1, Math.ceil(expTotal / pageSize));
    const expPage = Math.max(1, Math.min(expTotalPages, params.expensePage ?? 1));
    const paginatedExpenses = filteredExpenses.slice(
      (expPage - 1) * pageSize,
      expPage * pageSize,
    );

    const recentPayments = [...periodRecordedPayments]
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
      .slice(0, 4);
    const recentExpenses = [...periodExpensesAll]
      .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate))
      .slice(0, 4);

    return buildSuccess(
      {
        summary: {
          property,
          period,
          totalIncomeCollected,
          totalExpensesPaid,
          pendingExpensesTotal,
          pendingExpensesCount: periodPendingExpenses.length,
          netOperatingBalance,
          outstandingRentTotal,
          unpaidObligationsCount,
          partialObligationsCount,
          overdueObligationsCount,
        },
        payments: paginatedPayments,
        allPropertyBookingsForPayment: collectibleBookings,
        obligations: filteredObligations,
        expenses: paginatedExpenses,
        recentPayments,
        recentExpenses,
        attentionObligations,
        monthlySeries,
        incomeByCategory,
        expensesByCategory,
        paymentCategories: getMastersByGroup("PAYMENT_CATEGORY"),
        paymentModes: getMastersByGroup("PAYMENT_MODE"),
        expenseCategories: getMastersByGroup("EXPENSE_CATEGORY"),
        paymentPagination: {
          page: payPage,
          pageSize,
          totalItems: payTotal,
          totalPages: payTotalPages,
          hasNextPage: payPage < payTotalPages,
          hasPrevPage: payPage > 1,
        },
        expensePagination: {
          page: expPage,
          pageSize,
          totalItems: expTotal,
          totalPages: expTotalPages,
          hasNextPage: expPage < expTotalPages,
          hasPrevPage: expPage > 1,
        },
      },
      { propertyId: property.id },
    );
  }

  async recordOwnerPayment(
    input: RecordOwnerPaymentInput,
  ): Promise<ApiResponse<OwnerPaymentRecordDto>> {
    hydrateRuntimeStore();

    if (
      input.idempotencyKey &&
      processedPaymentMutations.has(input.idempotencyKey)
    ) {
      return buildSuccess(
        processedPaymentMutations.get(input.idempotencyKey)!,
        { idempotentReplay: true },
      );
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated payment recording error. Entered payment fields remain preserved — please retry.",
        }),
        requestId: generateRequestId("FIN"),
      };
    }

    const fieldErrors: Record<string, string[]> = {};
    const property = MOCK_PROPERTIES.find((p) => p.id === input.propertyId);
    if (!property) {
      fieldErrors.propertyId = ["Assigned property does not exist."];
    }

    const payCats = getMastersByGroup("PAYMENT_CATEGORY");
    const matchedCat = payCats.find((c) => c.code === input.categoryCode);
    if (!matchedCat) {
      fieldErrors.categoryCode = ["Select a valid payment category."];
    }

    const payModes = getMastersByGroup("PAYMENT_MODE");
    const matchedMode = payModes.find((m) => m.code === input.paymentModeCode);
    if (!matchedMode) {
      fieldErrors.paymentModeCode = ["Select an active payment mode."];
    }

    const payerName = input.payerName.trim();
    if (payerName.length < 2) {
      fieldErrors.payerName = ["Payer name is required."];
    }

    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      fieldErrors.amount = ["Payment amount must be greater than ₹0."];
    }

    if (!isValidCalendarIsoDate(input.paymentDate.trim())) {
      fieldErrors.paymentDate = ["Enter a valid calendar date (YYYY-MM-DD)."];
    }

    if (
      Object.keys(fieldErrors).length > 0 ||
      !property ||
      !matchedCat ||
      !matchedMode
    ) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: !property
            ? `Property "${input.propertyId}" was not found.`
            : "Please review the highlighted payment fields.",
          fieldErrors,
        }),
        requestId: generateRequestId("FIN"),
      };
    }

    const amount = Math.round(input.amount);
    let linkedBooking: OwnerBookingDto | undefined;
    let linkedResidentId: string | undefined;

    if (input.bookingId?.trim()) {
      linkedBooking = runtimeBookings.find((b) => b.id === input.bookingId);
      if (!linkedBooking || linkedBooking.propertyId !== property.id) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message:
              "Selected booking does not belong to the active property.",
          }),
          requestId: generateRequestId("FIN"),
        };
      }

      if (
        linkedBooking.bookingStatus === "CANCELLED" ||
        linkedBooking.bookingStatus === "REJECTED" ||
        linkedBooking.paymentStatus === "REFUNDED"
      ) {
        return {
          success: false,
          error: createApiErrorDetail(409, {
            message: `Booking ${linkedBooking.bookingReference} is ${linkedBooking.bookingStatus} and cannot accept payments.`,
          }),
          requestId: generateRequestId("FIN"),
        };
      }

      const existingPaid = runtimePayments
        .filter(
          (p) =>
            p.bookingId === linkedBooking!.id &&
            p.propertyId === property.id &&
            p.recordedStatus === "RECORDED",
        )
        .reduce((sum, p) => sum + p.amount, 0);

      const remainingPayable = Math.max(
        0,
        linkedBooking.pricing.totalPayable - existingPaid,
      );

      if (amount > remainingPayable) {
        return {
          success: false,
          error: createApiErrorDetail(409, {
            message: `Payment of ₹${amount.toLocaleString("en-IN")} exceeds remaining payable balance (₹${remainingPayable.toLocaleString("en-IN")}) for ${linkedBooking.bookingReference}.`,
            fieldErrors: {
              amount: [
                `Maximum payable balance remaining is ₹${remainingPayable.toLocaleString("en-IN")}.`,
              ],
            },
          }),
          requestId: generateRequestId("FIN"),
        };
      }

      const matchedResident = runtimeResidents.find(
        (r) =>
          r.sourceBookingId === linkedBooking!.id &&
          r.propertyId === property.id,
      );
      linkedResidentId = matchedResident?.id;
    }

    const nowIso = new Date().toISOString();
    const createdPayment: OwnerPaymentRecordDto = {
      id: `pay_${Date.now().toString(36)}_${runtimePayments.length + 1}`,
      paymentReference: generatePaymentRef(),
      orgId: property.orgId,
      propertyId: property.id,
      propertyName: property.name,
      propertyCode: property.code,
      bookingId: linkedBooking?.id,
      bookingReference: linkedBooking?.bookingReference,
      residentId: linkedResidentId,
      payerName,
      categoryCode: matchedCat.code as OwnerPaymentCategoryCode,
      categoryLabel: matchedCat.label,
      amount,
      paymentDate: input.paymentDate.trim(),
      paymentModeCode: matchedMode.code as OwnerPaymentModeCode,
      paymentModeLabel: matchedMode.label,
      externalReference: input.externalReference?.trim() || undefined,
      notes: input.notes?.trim() || undefined,
      recordedBy: "Vikram Chatterjee (Owner)",
      recordedStatus: "RECORDED",
      createdAtIso: nowIso,
      isDemoMock: true,
    };

    runtimePayments.unshift(createdPayment);

    // Synchronize booking paymentStatus strictly (never mutating bookingStatus or resident status)
    if (linkedBooking) {
      const updatedPaidTotal = runtimePayments
        .filter(
          (p) =>
            p.bookingId === linkedBooking!.id &&
            p.propertyId === property.id &&
            p.recordedStatus === "RECORDED",
        )
        .reduce((sum, p) => sum + p.amount, 0);

      linkedBooking.paymentStatus =
        updatedPaidTotal >= linkedBooking.pricing.totalPayable
          ? "PAID"
          : updatedPaidTotal > 0
            ? "PART_PAID"
            : "UNPAID";

      if (linkedBooking.paymentStatus === "PAID") {
        linkedBooking.invoiceStatus = "PAID";
      } else if (
        linkedBooking.paymentStatus === "PART_PAID" &&
        (linkedBooking.invoiceStatus === "NOT_ISSUED" ||
          linkedBooking.invoiceStatus === "DRAFT")
      ) {
        linkedBooking.invoiceStatus = "DUE";
      }

      linkedBooking.updatedAtIso = nowIso;
      linkedBooking.activityLog.push({
        id: `act_pay_${Date.now().toString(36)}_${linkedBooking.activityLog.length + 1}`,
        timestampIso: nowIso,
        actorLabel: "Vikram Chatterjee (Owner)",
        action: `Recorded payment ${createdPayment.paymentReference} (₹${amount.toLocaleString("en-IN")})`,
        note: `Booking payment status synced to ${linkedBooking.paymentStatus}.`,
      });
      persistRuntimeBookings();
    }

    if (input.idempotencyKey) {
      processedPaymentMutations.set(
        input.idempotencyKey,
        cloneData(createdPayment),
      );
    }
    persistRuntimeFinance();

    return buildSuccess(createdPayment, { propertyId: property.id });
  }

  async saveOwnerExpense(
    input: SaveOwnerExpenseInput,
  ): Promise<ApiResponse<OwnerExpenseRecordDto>> {
    hydrateRuntimeStore();

    if (
      input.idempotencyKey &&
      processedExpenseMutations.has(input.idempotencyKey)
    ) {
      return buildSuccess(
        processedExpenseMutations.get(input.idempotencyKey)!,
        { idempotentReplay: true },
      );
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated expense save error. Entered expense values remain intact — please retry.",
        }),
        requestId: generateRequestId("FIN"),
      };
    }

    const fieldErrors: Record<string, string[]> = {};
    const property = MOCK_PROPERTIES.find((p) => p.id === input.propertyId);
    if (!property) {
      fieldErrors.propertyId = ["Assigned property does not exist."];
    }

    const expCats = getMastersByGroup("EXPENSE_CATEGORY");
    const matchedCat = expCats.find((c) => c.code === input.categoryCode);
    if (!matchedCat) {
      fieldErrors.categoryCode = ["Select a valid expense category."];
    }

    const description = input.description.trim();
    if (description.length < 3) {
      fieldErrors.description = [
        "Expense description is required (at least 3 characters).",
      ];
    }

    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      fieldErrors.amount = ["Expense amount must be greater than ₹0."];
    }

    if (!isValidCalendarIsoDate(input.expenseDate.trim())) {
      fieldErrors.expenseDate = ["Enter a valid calendar date (YYYY-MM-DD)."];
    }

    const payModes = getMastersByGroup("PAYMENT_MODE");
    let matchedMode: DynamicMasterOptionDto | undefined;
    if (input.expenseStatus === "PAID") {
      matchedMode = payModes.find((m) => m.code === input.paymentModeCode);
      if (!matchedMode) {
        fieldErrors.paymentModeCode = [
          "Select the payment mode used for a Paid expense.",
        ];
      }
    } else if (input.paymentModeCode) {
      matchedMode = payModes.find((m) => m.code === input.paymentModeCode);
      if (!matchedMode) {
        fieldErrors.paymentModeCode = ["Select a valid payment mode."];
      }
    }

    if (Object.keys(fieldErrors).length > 0 || !property || !matchedCat) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: !property
            ? `Property "${input.propertyId}" was not found.`
            : "Please resolve the highlighted expense fields.",
          fieldErrors,
        }),
        requestId: generateRequestId("FIN"),
      };
    }

    const roundedAmount = Math.round(input.amount);
    const nowIso = new Date().toISOString();

    if (input.id) {
      const existing = runtimeExpenses.find(
        (e) => e.id === input.id && e.propertyId === property.id,
      );
      if (!existing) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message: `Expense "${input.id}" was not found for this property.`,
          }),
          requestId: generateRequestId("FIN"),
        };
      }

      // Paid expense financial immutability guard
      if (existing.expenseStatus === "PAID") {
        if (
          roundedAmount !== existing.amount ||
          input.expenseDate.trim() !== existing.expenseDate ||
          input.expenseStatus !== existing.expenseStatus ||
          input.paymentModeCode !== existing.paymentModeCode
        ) {
          return {
            success: false,
            error: createApiErrorDetail(409, {
              message: `Paid expense ${existing.expenseReference} locks amount, expense date, payment mode, and status to preserve financial integrity.`,
            }),
            requestId: generateRequestId("FIN"),
          };
        }
      } else {
        existing.amount = roundedAmount;
        existing.expenseDate = input.expenseDate.trim();
        existing.expenseStatus = input.expenseStatus;
        existing.paymentModeCode = matchedMode?.code as
          | OwnerPaymentModeCode
          | undefined;
        existing.paymentModeLabel = matchedMode?.label;
      }

      existing.categoryCode = matchedCat.code;
      existing.categoryLabel = matchedCat.label;
      existing.description = description;
      existing.supplierOrPayee = input.supplierOrPayee?.trim() || undefined;
      existing.referenceNo = input.referenceNo?.trim() || undefined;
      existing.notes = input.notes?.trim() || undefined;
      existing.updatedAtIso = nowIso;

      if (input.idempotencyKey) {
        processedExpenseMutations.set(input.idempotencyKey, cloneData(existing));
      }
      persistRuntimeFinance();
      return buildSuccess(existing, { propertyId: property.id });
    }

    const created: OwnerExpenseRecordDto = {
      id: `exp_${Date.now().toString(36)}_${runtimeExpenses.length + 1}`,
      expenseReference: generateExpenseRef(),
      orgId: property.orgId,
      propertyId: property.id,
      propertyName: property.name,
      propertyCode: property.code,
      categoryCode: matchedCat.code,
      categoryLabel: matchedCat.label,
      description,
      amount: roundedAmount,
      expenseDate: input.expenseDate.trim(),
      paymentModeCode: matchedMode?.code as OwnerPaymentModeCode | undefined,
      paymentModeLabel: matchedMode?.label,
      supplierOrPayee: input.supplierOrPayee?.trim() || undefined,
      referenceNo: input.referenceNo?.trim() || undefined,
      notes: input.notes?.trim() || undefined,
      expenseStatus: input.expenseStatus,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      isDemoMock: true,
    };

    runtimeExpenses.unshift(created);
    if (input.idempotencyKey) {
      processedExpenseMutations.set(input.idempotencyKey, cloneData(created));
    }
    persistRuntimeFinance();

    return buildSuccess(created, { propertyId: property.id });
  }
}
