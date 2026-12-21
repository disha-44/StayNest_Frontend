"use client";

import * as React from "react";
import {
  AlertCircle,
  BarChart3,
  Building2,
  CalendarDays,
  Edit3,
  Eye,
  Inbox,
  IndianRupee,
  Info,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Wallet,
} from "lucide-react";
import { useOwnerContext } from "@/app/(owner)/admin/owner-context";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { useToast } from "@/components/feedback/toast";
import { FinanceChartCard } from "@/components/owner/finance-chart-card";
import { FinanceExpenseDialog } from "@/components/owner/finance-expense-dialog";
import { FinancePaymentDialog } from "@/components/owner/finance-payment-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
import { Pagination } from "@/components/tables/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDateLabel, formatMoney } from "@/lib/utils/format";
import {
  financeService,
  type FinanceReportingPeriod,
  type ObligationDueStatus,
  type OwnerExpenseRecordDto,
  type OwnerExpenseSortOption,
  type OwnerExpenseStatus,
  type OwnerFinanceResultDto,
  type OwnerObligationSortOption,
  type OwnerPaymentCategoryCode,
  type OwnerPaymentModeCode,
  type OwnerPaymentRecordDto,
  type OwnerPaymentSortOption,
  type OwnerRentObligationDto,
} from "@/modules/finance";
import type { BookingPaymentStatus } from "@/types/entities";

const DEFAULT_PAGE_SIZE = 4;

export function FinanceWorkspace() {
  const { selectedPropertyId, properties } = useOwnerContext();
  const { notify } = useToast();

  const [activeTab, setActiveTab] = React.useState<
    "overview" | "collection" | "payments" | "expenses" | "reports"
  >("overview");

  // Reporting period
  const [period, setPeriod] =
    React.useState<FinanceReportingPeriod>("THIS_MONTH");
  const [customDateFrom, setCustomDateFrom] = React.useState("2026-10-01");
  const [customDateTo, setCustomDateTo] = React.useState("2026-12-31");

  // Obligation filters
  const [obSearch, setObSearch] = React.useState("");
  const [obStatus, setObStatus] = React.useState<BookingPaymentStatus | "ALL">(
    "ALL",
  );
  const [obDueStatus, setObDueStatus] = React.useState<
    ObligationDueStatus | "ALL"
  >("ALL");
  const [obSort, setObSort] =
    React.useState<OwnerObligationSortOption>("outstanding_desc");

  // Payment history filters
  const [paySearch, setPaySearch] = React.useState("");
  const [payCategory, setPayCategory] = React.useState<
    OwnerPaymentCategoryCode | "ALL"
  >("ALL");
  const [payMode, setPayMode] = React.useState<OwnerPaymentModeCode | "ALL">(
    "ALL",
  );
  const [payDateFrom, setPayDateFrom] = React.useState("");
  const [payDateTo, setPayDateTo] = React.useState("");
  const [paySort, setPaySort] =
    React.useState<OwnerPaymentSortOption>("date_desc");
  const [payPage, setPayPage] = React.useState(1);

  // Expense filters
  const [expSearch, setExpSearch] = React.useState("");
  const [expCategory, setExpCategory] = React.useState("ALL");
  const [expStatus, setExpStatus] = React.useState<OwnerExpenseStatus | "ALL">(
    "ALL",
  );
  const [expDateFrom, setExpDateFrom] = React.useState("");
  const [expDateTo, setExpDateTo] = React.useState("");
  const [expSort, setExpSort] =
    React.useState<OwnerExpenseSortOption>("date_desc");
  const [expPage, setExpPage] = React.useState(1);

  // Data state
  const [financeData, setFinanceData] =
    React.useState<OwnerFinanceResultDto | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [refreshToken, setRefreshToken] = React.useState(0);
  const [loadedQueryKey, setLoadedQueryKey] = React.useState("");

  // Dialog & Drawer state
  const [payDialogOpen, setPayDialogOpen] = React.useState(false);
  const [payTargetObligation, setPayTargetObligation] =
    React.useState<OwnerRentObligationDto | null>(null);
  const [expDialogOpen, setExpDialogOpen] = React.useState(false);
  const [editingExpense, setEditingExpense] =
    React.useState<OwnerExpenseRecordDto | null>(null);
  const [viewingObligation, setViewingObligation] =
    React.useState<OwnerRentObligationDto | null>(null);

  const activeProperty =
    properties.find((p) => p.id === selectedPropertyId) ?? properties[0];
  const propertyId = activeProperty?.id ?? "";

  const currentQueryKey = `${propertyId}|${period}|${customDateFrom}|${customDateTo}|${obSearch}|${obStatus}|${obDueStatus}|${obSort}|${paySearch}|${payCategory}|${payMode}|${payDateFrom}|${payDateTo}|${paySort}|${payPage}|${expSearch}|${expCategory}|${expStatus}|${expDateFrom}|${expDateTo}|${expSort}|${expPage}|${refreshToken}`;
  const isLoading = loadedQueryKey !== currentQueryKey;

  React.useEffect(() => {
    if (!propertyId) return;
    let active = true;

    financeService
      .listOwnerFinance({
        propertyId,
        period,
        customDateFrom: period === "CUSTOM" ? customDateFrom : undefined,
        customDateTo: period === "CUSTOM" ? customDateTo : undefined,
        obligationSearch: obSearch || undefined,
        obligationStatus: obStatus,
        obligationDueStatus: obDueStatus,
        obligationSort: obSort,
        paymentSearch: paySearch || undefined,
        paymentCategory: payCategory,
        paymentMode: payMode,
        paymentDateFrom: payDateFrom || undefined,
        paymentDateTo: payDateTo || undefined,
        paymentSort: paySort,
        paymentPage: payPage,
        expenseSearch: expSearch || undefined,
        expenseCategory: expCategory === "ALL" ? undefined : expCategory,
        expenseStatus: expStatus,
        expenseDateFrom: expDateFrom || undefined,
        expenseDateTo: expDateTo || undefined,
        expenseSort: expSort,
        expensePage: expPage,
        pageSize: DEFAULT_PAGE_SIZE,
      })
      .then((res) => {
        if (!active) return;
        setRequestId(res.requestId);
        if (!res.success) {
          setErrorMessage(
            res.error?.message ?? "Unable to load finance data for this property.",
          );
          setLoadedQueryKey(currentQueryKey);
          return;
        }
        if (!res.data) {
          setErrorMessage("Unable to load finance data for this property.");
          setLoadedQueryKey(currentQueryKey);
          return;
        }

        setErrorMessage(null);
        setFinanceData(res.data);
        setLoadedQueryKey(currentQueryKey);

        setViewingObligation((prev) => {
          if (!prev) return null;
          return (
            res.data!.obligations.find((o) => o.bookingId === prev.bookingId) ??
            null
          );
        });
      });

    return () => {
      active = false;
    };
  }, [
    propertyId,
    period,
    customDateFrom,
    customDateTo,
    obSearch,
    obStatus,
    obDueStatus,
    obSort,
    paySearch,
    payCategory,
    payMode,
    payDateFrom,
    payDateTo,
    paySort,
    payPage,
    expSearch,
    expCategory,
    expStatus,
    expDateFrom,
    expDateTo,
    expSort,
    expPage,
    refreshToken,
    currentQueryKey,
  ]);

  const handleOpenRecordPayment = (obligation?: OwnerRentObligationDto | null) => {
    setPayTargetObligation(obligation ?? null);
    setPayDialogOpen(true);
  };

  const handleOpenAddExpense = () => {
    setEditingExpense(null);
    setExpDialogOpen(true);
  };

  const handleOpenEditExpense = (expense: OwnerExpenseRecordDto) => {
    setEditingExpense(expense);
    setExpDialogOpen(true);
  };

  const handlePaymentRecorded = (payment: OwnerPaymentRecordDto) => {
    setPayDialogOpen(false);
    setPayTargetObligation(null);
    setPayPage(1);
    setRefreshToken((n) => n + 1);
    notify({
      variant: "success",
      title: `Recorded ${payment.paymentReference}`,
      description: `${formatMoney(payment.amount)} received from ${payment.payerName} (${payment.paymentModeLabel}).`,
    });
  };

  const handleExpenseSaved = (
    expense: OwnerExpenseRecordDto,
    mode: "create" | "edit",
  ) => {
    setExpDialogOpen(false);
    setEditingExpense(null);
    setExpPage(1);
    setRefreshToken((n) => n + 1);
    notify({
      variant: "success",
      title:
        mode === "edit"
          ? `Updated ${expense.expenseReference}`
          : `Recorded ${expense.expenseReference}`,
      description: `${expense.description} (${formatMoney(expense.amount)} · ${expense.expenseStatus === "PAID" ? "Paid" : "Pending"}).`,
    });
  };

  const summary = financeData?.summary;
  const obligations = financeData?.obligations ?? [];
  const attentionObligations = financeData?.attentionObligations ?? [];
  const payments = financeData?.payments ?? [];
  const expenses = financeData?.expenses ?? [];
  const recentPayments = financeData?.recentPayments ?? [];
  const recentExpenses = financeData?.recentExpenses ?? [];
  const monthlySeries = financeData?.monthlySeries ?? [];
  const incomeByCategory = financeData?.incomeByCategory ?? [];
  const expensesByCategory = financeData?.expensesByCategory ?? [];
  const paymentCategories = financeData?.paymentCategories ?? [];
  const paymentModes = financeData?.paymentModes ?? [];
  const expenseCategories = financeData?.expenseCategories ?? [];

  const obligationColumns: DataTableColumn<OwnerRentObligationDto>[] = [
    {
      key: "booking",
      header: "Booking & Resident",
      renderCell: (row) => (
        <div className="space-y-0.5">
          <span className="font-mono text-xs font-bold text-primary">
            {row.bookingReference}
          </span>
          <p className="font-semibold text-foreground">{row.guestName}</p>
          <p className="text-xs text-muted-foreground">
            {row.roomCategoryName}
            {row.assignedRoomLabel ? ` · ${row.assignedRoomLabel}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "payable",
      header: "Payable / Paid",
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="staynest-money font-semibold text-foreground">
            Payable: {formatMoney(row.payableAmount)}
          </p>
          <p className="staynest-money font-medium text-emerald-700">
            Paid: {formatMoney(row.paidAmount)}
          </p>
        </div>
      ),
    },
    {
      key: "outstanding",
      header: "Outstanding",
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="staynest-money text-sm font-extrabold text-foreground">
            {formatMoney(row.outstandingAmount)}
          </p>
          <StatusBadge status={row.dueStatus} />
        </div>
      ),
    },
    {
      key: "status",
      header: "Payment Status",
      renderCell: (row) => (
        <div className="space-y-1">
          <StatusBadge status={row.paymentStatus} />
          <p className="text-[11px] text-muted-foreground">
            Move-in: {formatDateLabel(row.moveInDate)}
          </p>
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      renderCell: (row) => (
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setViewingObligation(row)}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Receipts ({row.linkedPaymentCount})
          </Button>
          {row.outstandingAmount > 0 && (
            <Button
              type="button"
              size="sm"
              onClick={() => handleOpenRecordPayment(row)}
            >
              Collect
            </Button>
          )}
        </div>
      ),
    },
  ];

  const paymentColumns: DataTableColumn<OwnerPaymentRecordDto>[] = [
    {
      key: "ref",
      header: "Receipt Ref",
      renderCell: (row) => (
        <div className="space-y-0.5">
          <span className="font-mono text-xs font-bold text-primary">
            {row.paymentReference}
          </span>
          <p className="text-xs font-medium text-foreground">
            {formatDateLabel(row.paymentDate)}
          </p>
        </div>
      ),
    },
    {
      key: "payer",
      header: "Payer / Linked Booking",
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-foreground">{row.payerName}</p>
          <p className="text-muted-foreground">
            {row.bookingReference
              ? `Booking: ${row.bookingReference}`
              : "Non-booking property receipt"}
          </p>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category & Mode",
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-foreground">{row.categoryLabel}</p>
          <p className="text-muted-foreground">
            {row.paymentModeLabel}
            {row.externalReference ? ` · ${row.externalReference}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      renderCell: (row) => (
        <strong className="staynest-money text-sm font-extrabold text-emerald-700">
          {formatMoney(row.amount)}
        </strong>
      ),
    },
    {
      key: "status",
      header: "Status",
      className: "text-right",
      renderCell: (row) => <StatusBadge status={row.recordedStatus} />,
    },
  ];

  const expenseColumns: DataTableColumn<OwnerExpenseRecordDto>[] = [
    {
      key: "ref",
      header: "Expense & Ref",
      renderCell: (row) => (
        <div className="space-y-0.5">
          <span className="font-mono text-xs font-bold text-primary">
            {row.expenseReference}
          </span>
          <p className="font-semibold text-foreground">{row.description}</p>
          <p className="text-xs text-muted-foreground">{row.categoryLabel}</p>
        </div>
      ),
    },
    {
      key: "payee",
      header: "Payee & Mode",
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-medium text-foreground">
            {row.supplierOrPayee ?? "Direct property expense"}
          </p>
          <p className="text-muted-foreground">
            {row.paymentModeLabel ?? "Awaiting payment"}
            {row.referenceNo ? ` · ${row.referenceNo}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "date",
      header: "Date",
      renderCell: (row) => (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
          <CalendarDays className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          {formatDateLabel(row.expenseDate)}
        </span>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      renderCell: (row) => (
        <strong className="staynest-money text-sm font-extrabold text-foreground">
          {formatMoney(row.amount)}
        </strong>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (row) => <StatusBadge status={row.expenseStatus} />,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      renderCell: (row) => (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => handleOpenEditExpense(row)}
        >
          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
          Edit
        </Button>
      ),
    },
  ];

  const hasPayFilters =
    paySearch.trim() !== "" ||
    payCategory !== "ALL" ||
    payMode !== "ALL" ||
    payDateFrom !== "" ||
    payDateTo !== "";

  const hasExpFilters =
    expSearch.trim() !== "" ||
    expCategory !== "ALL" ||
    expStatus !== "ALL" ||
    expDateFrom !== "" ||
    expDateTo !== "";

  const hasObFilters =
    obSearch.trim() !== "" ||
    obStatus !== "ALL" ||
    obDueStatus !== "ALL";

  return (
    <div className="min-w-0 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            OWNER / {activeProperty?.name ?? "PROPERTY"}
          </p>
          <h1 className="font-heading mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Rent & Finance
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track owner-recorded rent receipts, booking-level outstanding dues,
            operating expenses, and net operating balance for each property.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <Button type="button" variant="outline" onClick={handleOpenAddExpense}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Record Expense
          </Button>
          <Button type="button" onClick={() => handleOpenRecordPayment(null)}>
            <IndianRupee className="h-4 w-4" aria-hidden="true" />
            Record Payment
          </Button>
        </div>
      </div>

      {/* Property Scope + Reporting Period Bar */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2 text-xs text-foreground">
            <Building2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              Scoped to <strong>{activeProperty?.name}</strong> (
              {activeProperty?.locality}) · Owner-entered demo ledger
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={period}
              onValueChange={(v) => setPeriod(v as FinanceReportingPeriod)}
            >
              <SelectTrigger
                className="w-48"
                aria-label="Reporting period"
              >
                <SelectValue placeholder="Reporting period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="THIS_MONTH">This Month</SelectItem>
                <SelectItem value="LAST_MONTH">Last Month</SelectItem>
                <SelectItem value="LAST_3_MONTHS">Last 3 Months</SelectItem>
                <SelectItem value="THIS_YEAR">This Year</SelectItem>
                <SelectItem value="CUSTOM">Custom Date Range</SelectItem>
              </SelectContent>
            </Select>

            {period === "CUSTOM" && (
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="date"
                  aria-label="Custom period start date"
                  value={customDateFrom}
                  onChange={(e) => setCustomDateFrom(e.target.value)}
                  className="w-40"
                />
                <span className="text-xs text-muted-foreground">to</span>
                <Input
                  type="date"
                  aria-label="Custom period end date"
                  value={customDateTo}
                  onChange={(e) => setCustomDateTo(e.target.value)}
                  className="w-40"
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 4 Summary KPI Cards */}
      {summary ? (
        <section
          aria-label="Finance summary KPIs"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Total Income Collected
              </p>
              <p className="font-heading staynest-money mt-1 text-2xl font-extrabold text-emerald-700">
                {formatMoney(summary.totalIncomeCollected)}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Recorded receipts · {summary.period.label}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Total Expenses
              </p>
              <p className="font-heading staynest-money mt-1 text-2xl font-extrabold text-foreground">
                {formatMoney(summary.totalExpensesPaid)}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Paid in {summary.period.label}
                {summary.pendingExpensesCount > 0
                  ? ` · ${summary.pendingExpensesCount} pending (${formatMoney(summary.pendingExpensesTotal)})`
                  : ""}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Net Operating Balance
              </p>
              <p
                className={`font-heading staynest-money mt-1 text-2xl font-extrabold ${
                  summary.netOperatingBalance >= 0
                    ? "text-primary"
                    : "text-destructive"
                }`}
              >
                {formatMoney(summary.netOperatingBalance)}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Collected minus paid expenses (not bank cash)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Outstanding Rent
              </p>
              <p className="font-heading staynest-money mt-1 text-2xl font-extrabold text-amber-700">
                {formatMoney(summary.outstandingRentTotal)}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {summary.unpaidObligationsCount} unpaid ·{" "}
                {summary.partialObligationsCount} partial
                {summary.overdueObligationsCount > 0
                  ? ` · ${summary.overdueObligationsCount} overdue`
                  : ""}
              </p>
            </CardContent>
          </Card>
        </section>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {errorMessage ? (
        <ErrorState
          title="Unable to load finance workspace"
          message={errorMessage}
          requestId={requestId}
          onRetry={() => setRefreshToken((n) => n + 1)}
        />
      ) : isLoading && !financeData ? (
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <Tabs
          value={activeTab}
          onValueChange={(v) =>
            setActiveTab(
              v as
                | "overview"
                | "collection"
                | "payments"
                | "expenses"
                | "reports",
            )
          }
        >
          <TabsList className="flex-wrap">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="collection">
              Rent Collection ({obligations.length})
            </TabsTrigger>
            <TabsTrigger value="payments">
              Payment History ({financeData?.paymentPagination.totalItems ?? 0})
            </TabsTrigger>
            <TabsTrigger value="expenses">
              Expenses ({financeData?.expensePagination.totalItems ?? 0})
            </TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
          </TabsList>

          {/* TAB 1: OVERVIEW */}
          <TabsContent value="overview" className="mt-4 space-y-5">
            <div className="grid gap-5 lg:grid-cols-3">
              <div className="min-w-0 lg:col-span-2">
                <FinanceChartCard
                  periodLabel={summary?.period.label ?? "Selected Period"}
                  data={monthlySeries}
                />
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <AlertCircle
                      className="h-4 w-4 text-amber-600"
                      aria-hidden="true"
                    />
                    Pending & Partial Dues ({attentionObligations.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {attentionObligations.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      All active bookings for {activeProperty?.name} are settled.
                    </p>
                  ) : (
                    attentionObligations.slice(0, 4).map((ob) => (
                      <div
                        key={ob.bookingId}
                        className="flex items-center justify-between gap-2 rounded-[14px] border border-border bg-muted/30 p-3 text-xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate font-bold text-foreground">
                            {ob.guestName}
                          </p>
                          <p className="text-muted-foreground">
                            {ob.bookingReference} · Due{" "}
                            <strong className="staynest-money text-foreground">
                              {formatMoney(ob.outstandingAmount)}
                            </strong>
                          </p>
                          <StatusBadge status={ob.paymentStatus} />
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleOpenRecordPayment(ob)}
                        >
                          Collect
                        </Button>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {/* Recent Payments */}
              <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Receipt className="h-4 w-4 text-primary" aria-hidden="true" />
                    Recent Payment Receipts
                  </CardTitle>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setActiveTab("payments")}
                  >
                    View all
                  </Button>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {recentPayments.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No payment receipts recorded in {summary?.period.label}.
                    </p>
                  ) : (
                    recentPayments.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-[12px] border border-border px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {p.payerName} · {p.categoryLabel}
                          </p>
                          <p className="text-muted-foreground">
                            {p.paymentReference} · {formatDateLabel(p.paymentDate)} ·{" "}
                            {p.paymentModeLabel}
                          </p>
                        </div>
                        <strong className="staynest-money shrink-0 font-bold text-emerald-700">
                          +{formatMoney(p.amount)}
                        </strong>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Recent Expenses */}
              <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Wallet className="h-4 w-4 text-primary" aria-hidden="true" />
                    Recent Expenses
                  </CardTitle>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setActiveTab("expenses")}
                  >
                    View all
                  </Button>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {recentExpenses.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No operating expenses logged in {summary?.period.label}.
                    </p>
                  ) : (
                    recentExpenses.map((e) => (
                      <div
                        key={e.id}
                        className="flex items-center justify-between gap-2 rounded-[12px] border border-border px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {e.description}
                          </p>
                          <p className="text-muted-foreground">
                            {e.expenseReference} · {formatDateLabel(e.expenseDate)} ·{" "}
                            {e.categoryLabel}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <StatusBadge status={e.expenseStatus} />
                          <strong className="staynest-money font-bold text-foreground">
                            {formatMoney(e.amount)}
                          </strong>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* TAB 2: RENT COLLECTION & OUTSTANDING DUES */}
          <TabsContent value="collection" className="mt-4 space-y-4">
            <div className="flex items-start gap-2 rounded-[14px] border border-border bg-card p-3.5 text-xs text-muted-foreground">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <p>
                <strong>Booking-level collection view:</strong> Outstanding = Booking
                Payable − Recorded Linked Payments. Recurring monthly rent billing
                schedules and automated late-fee/overdue invoices are deferred to
                later phases.
              </p>
            </div>

            <Card>
              <CardContent className="grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-5">
                <div className="relative lg:col-span-2">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    value={obSearch}
                    onChange={(e) => setObSearch(e.target.value)}
                    placeholder="Search resident or booking ref..."
                    aria-label="Search rent obligations"
                    className="pl-9"
                  />
                </div>

                <Select
                  value={obStatus}
                  onValueChange={(v) =>
                    setObStatus(v as BookingPaymentStatus | "ALL")
                  }
                >
                  <SelectTrigger aria-label="Filter by payment status">
                    <SelectValue placeholder="All payment statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All payment statuses</SelectItem>
                    <SelectItem value="UNPAID">Unpaid</SelectItem>
                    <SelectItem value="PART_PAID">Partially paid</SelectItem>
                    <SelectItem value="PAID">Paid</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={obDueStatus}
                  onValueChange={(v) =>
                    setObDueStatus(v as ObligationDueStatus | "ALL")
                  }
                >
                  <SelectTrigger aria-label="Filter by due status">
                    <SelectValue placeholder="All due statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All due statuses</SelectItem>
                    <SelectItem value="NOT_SET">No due date</SelectItem>
                    <SelectItem value="UPCOMING">Upcoming</SelectItem>
                    <SelectItem value="OVERDUE">Overdue</SelectItem>
                    <SelectItem value="SETTLED">Settled</SelectItem>
                  </SelectContent>
                </Select>

                <div className="flex gap-2">
                  <Select
                    value={obSort}
                    onValueChange={(v) =>
                      setObSort(v as OwnerObligationSortOption)
                    }
                  >
                    <SelectTrigger aria-label="Sort rent obligations">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="outstanding_desc">
                        Outstanding: High to Low
                      </SelectItem>
                      <SelectItem value="outstanding_asc">
                        Outstanding: Low to High
                      </SelectItem>
                      <SelectItem value="movein_asc">
                        Move-in: Earliest
                      </SelectItem>
                    </SelectContent>
                  </Select>

                  <Button
                    type="button"
                    variant="outline"
                    aria-label="Reset rent filters"
                    disabled={!hasObFilters && obSort === "outstanding_desc"}
                    onClick={() => {
                      setObSearch("");
                      setObStatus("ALL");
                      setObDueStatus("ALL");
                      setObSort("outstanding_desc");
                    }}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {obligations.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
                  <Inbox
                    className="h-8 w-8 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <p className="mt-3 font-bold text-foreground">
                    No booking obligations match these filters
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="hidden lg:block">
                  <DataTable
                    columns={obligationColumns}
                    data={obligations}
                    getRowKey={(row) => row.bookingId}
                  />
                </div>
                <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                  {obligations.map((ob) => (
                    <Card key={ob.bookingId}>
                      <CardContent className="space-y-3 p-4 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-mono font-bold text-primary">
                              {ob.bookingReference}
                            </span>
                            <h3 className="font-heading mt-0.5 text-base font-bold text-foreground">
                              {ob.guestName}
                            </h3>
                            <p className="text-muted-foreground">
                              {ob.roomCategoryName}
                            </p>
                          </div>
                          <StatusBadge status={ob.paymentStatus} />
                        </div>

                        <div className="grid grid-cols-3 gap-2 rounded-[12px] bg-muted/40 p-2.5">
                          <div>
                            <p className="text-muted-foreground">Payable</p>
                            <p className="staynest-money font-semibold">
                              {formatMoney(ob.payableAmount)}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Paid</p>
                            <p className="staynest-money font-semibold text-emerald-700">
                              {formatMoney(ob.paidAmount)}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Due</p>
                            <p className="staynest-money font-bold text-foreground">
                              {formatMoney(ob.outstandingAmount)}
                            </p>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="flex-1"
                            onClick={() => setViewingObligation(ob)}
                          >
                            Receipts ({ob.linkedPaymentCount})
                          </Button>
                          {ob.outstandingAmount > 0 && (
                            <Button
                              type="button"
                              size="sm"
                              className="flex-1"
                              onClick={() => handleOpenRecordPayment(ob)}
                            >
                              Collect
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </TabsContent>

          {/* TAB 3: IMMUTABLE PAYMENT HISTORY */}
          <TabsContent value="payments" className="mt-4 space-y-4">
            <div className="flex items-start gap-2 rounded-[14px] border border-border bg-card p-3.5 text-xs text-muted-foreground">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <p>
                Payment receipts are <strong>immutable</strong> after recording.
                Reversals and gateway refunds are deferred to later accounting phases.
              </p>
            </div>

            <Card>
              <CardContent className="grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    value={paySearch}
                    onChange={(e) => {
                      setPaySearch(e.target.value);
                      setPayPage(1);
                    }}
                    placeholder="Receipt ref, payer, or booking ref..."
                    aria-label="Search payments"
                    className="pl-9"
                  />
                </div>

                <Select
                  value={payCategory}
                  onValueChange={(v) => {
                    setPayCategory(v as OwnerPaymentCategoryCode | "ALL");
                    setPayPage(1);
                  }}
                >
                  <SelectTrigger aria-label="Filter payments by category">
                    <SelectValue placeholder="All categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All payment categories</SelectItem>
                    {paymentCategories.map((cat) => (
                      <SelectItem key={cat.code} value={cat.code}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={payMode}
                  onValueChange={(v) => {
                    setPayMode(v as OwnerPaymentModeCode | "ALL");
                    setPayPage(1);
                  }}
                >
                  <SelectTrigger aria-label="Filter payments by mode">
                    <SelectValue placeholder="All payment modes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All payment modes</SelectItem>
                    {paymentModes.map((m) => (
                      <SelectItem key={m.code} value={m.code}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Input
                  type="date"
                  aria-label="Payment date from"
                  value={payDateFrom}
                  onChange={(e) => {
                    setPayDateFrom(e.target.value);
                    setPayPage(1);
                  }}
                />

                <Input
                  type="date"
                  aria-label="Payment date to"
                  value={payDateTo}
                  onChange={(e) => {
                    setPayDateTo(e.target.value);
                    setPayPage(1);
                  }}
                />

                <div className="flex gap-2">
                  <Select
                    value={paySort}
                    onValueChange={(v) => {
                      setPaySort(v as OwnerPaymentSortOption);
                      setPayPage(1);
                    }}
                  >
                    <SelectTrigger aria-label="Sort payments">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="date_desc">Date: Newest</SelectItem>
                      <SelectItem value="date_asc">Date: Oldest</SelectItem>
                      <SelectItem value="amount_desc">
                        Amount: High to Low
                      </SelectItem>
                      <SelectItem value="amount_asc">
                        Amount: Low to High
                      </SelectItem>
                    </SelectContent>
                  </Select>

                  <Button
                    type="button"
                    variant="outline"
                    aria-label="Reset payment filters"
                    disabled={!hasPayFilters && paySort === "date_desc"}
                    onClick={() => {
                      setPaySearch("");
                      setPayCategory("ALL");
                      setPayMode("ALL");
                      setPayDateFrom("");
                      setPayDateTo("");
                      setPaySort("date_desc");
                      setPayPage(1);
                    }}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {payments.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
                  <Receipt
                    className="h-8 w-8 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <p className="mt-3 font-bold text-foreground">
                    No payment receipts match these filters
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="hidden lg:block">
                  <DataTable
                    columns={paymentColumns}
                    data={payments}
                    getRowKey={(row) => row.id}
                  />
                </div>
                <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                  {payments.map((row) => (
                    <Card key={row.id}>
                      <CardContent className="space-y-2 p-4 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-primary">
                            {row.paymentReference}
                          </span>
                          <StatusBadge status={row.recordedStatus} />
                        </div>
                        <p className="text-sm font-bold text-foreground">
                          {row.payerName} ·{" "}
                          <span className="staynest-money text-emerald-700">
                            {formatMoney(row.amount)}
                          </span>
                        </p>
                        <p className="text-muted-foreground">
                          {formatDateLabel(row.paymentDate)} · {row.categoryLabel}{" "}
                          · {row.paymentModeLabel}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                {financeData && financeData.paymentPagination.totalPages > 1 && (
                  <Pagination
                    meta={financeData.paymentPagination}
                    onPageChange={(nextPage) => setPayPage(nextPage)}
                  />
                )}
              </>
            )}
          </TabsContent>

          {/* TAB 4: EXPENSE MANAGEMENT */}
          <TabsContent value="expenses" className="mt-4 space-y-4">
            <Card>
              <CardContent className="grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    value={expSearch}
                    onChange={(e) => {
                      setExpSearch(e.target.value);
                      setExpPage(1);
                    }}
                    placeholder="Expense ref, description, or payee..."
                    aria-label="Search expenses"
                    className="pl-9"
                  />
                </div>

                <Select
                  value={expCategory}
                  onValueChange={(v) => {
                    setExpCategory(v);
                    setExpPage(1);
                  }}
                >
                  <SelectTrigger aria-label="Filter expenses by category">
                    <SelectValue placeholder="All expense categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All expense categories</SelectItem>
                    {expenseCategories.map((cat) => (
                      <SelectItem key={cat.code} value={cat.code}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={expStatus}
                  onValueChange={(v) => {
                    setExpStatus(v as OwnerExpenseStatus | "ALL");
                    setExpPage(1);
                  }}
                >
                  <SelectTrigger aria-label="Filter expenses by status">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All statuses</SelectItem>
                    <SelectItem value="PAID">Paid</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                  </SelectContent>
                </Select>

                <Input
                  type="date"
                  aria-label="Expense date from"
                  value={expDateFrom}
                  onChange={(e) => {
                    setExpDateFrom(e.target.value);
                    setExpPage(1);
                  }}
                />

                <Input
                  type="date"
                  aria-label="Expense date to"
                  value={expDateTo}
                  onChange={(e) => {
                    setExpDateTo(e.target.value);
                    setExpPage(1);
                  }}
                />

                <div className="flex gap-2">
                  <Select
                    value={expSort}
                    onValueChange={(v) => {
                      setExpSort(v as OwnerExpenseSortOption);
                      setExpPage(1);
                    }}
                  >
                    <SelectTrigger aria-label="Sort expenses">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="date_desc">Date: Newest</SelectItem>
                      <SelectItem value="date_asc">Date: Oldest</SelectItem>
                      <SelectItem value="amount_desc">
                        Amount: High to Low
                      </SelectItem>
                      <SelectItem value="amount_asc">
                        Amount: Low to High
                      </SelectItem>
                    </SelectContent>
                  </Select>

                  <Button
                    type="button"
                    variant="outline"
                    aria-label="Reset expense filters"
                    disabled={!hasExpFilters && expSort === "date_desc"}
                    onClick={() => {
                      setExpSearch("");
                      setExpCategory("ALL");
                      setExpStatus("ALL");
                      setExpDateFrom("");
                      setExpDateTo("");
                      setExpSort("date_desc");
                      setExpPage(1);
                    }}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {expenses.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
                  <Wallet
                    className="h-8 w-8 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <p className="mt-3 font-bold text-foreground">
                    No expenses match these filters
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="hidden lg:block">
                  <DataTable
                    columns={expenseColumns}
                    data={expenses}
                    getRowKey={(row) => row.id}
                  />
                </div>
                <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                  {expenses.map((row) => (
                    <Card key={row.id}>
                      <CardContent className="space-y-2.5 p-4 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-mono font-bold text-primary">
                              {row.expenseReference}
                            </span>
                            <p className="mt-0.5 text-sm font-bold text-foreground">
                              {row.description}
                            </p>
                          </div>
                          <StatusBadge status={row.expenseStatus} />
                        </div>
                        <p className="staynest-money text-sm font-extrabold text-foreground">
                          {formatMoney(row.amount)} · {row.categoryLabel}
                        </p>
                        <p className="text-muted-foreground">
                          {formatDateLabel(row.expenseDate)}
                          {row.supplierOrPayee ? ` · ${row.supplierOrPayee}` : ""}
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={() => handleOpenEditExpense(row)}
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit expense
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                {financeData && financeData.expensePagination.totalPages > 1 && (
                  <Pagination
                    meta={financeData.expensePagination}
                    onPageChange={(nextPage) => setExpPage(nextPage)}
                  />
                )}
              </>
            )}
          </TabsContent>

          {/* TAB 5: FINANCIAL REPORTS */}
          <TabsContent value="reports" className="mt-4 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
              <span>
                <strong>Demo Ledger Report ({summary?.period.label}):</strong>{" "}
                Reconciles strictly from owner-recorded receipts and Paid expenses.
                Pending bills are excluded from paid expense summaries.
              </span>
              <Badge variant="neutral">Demo/Mock Data · Non-Statutory</Badge>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Income by Payment Category
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs">
                  {incomeByCategory.length === 0 ? (
                    <p className="text-muted-foreground">
                      No recorded payments in {summary?.period.label}.
                    </p>
                  ) : (
                    incomeByCategory.map((row) => (
                      <div
                        key={row.categoryCode}
                        className="flex items-center justify-between rounded-[12px] bg-muted/40 px-3 py-2.5"
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            {row.categoryLabel}
                          </p>
                          <p className="text-muted-foreground">
                            {row.recordCount} receipt(s)
                          </p>
                        </div>
                        <strong className="staynest-money text-sm font-bold text-emerald-700">
                          {formatMoney(row.totalAmount)}
                        </strong>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Paid Expenses by Category
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs">
                  {expensesByCategory.length === 0 ? (
                    <p className="text-muted-foreground">
                      No paid expenses in {summary?.period.label}.
                    </p>
                  ) : (
                    expensesByCategory.map((row) => (
                      <div
                        key={row.categoryCode}
                        className="flex items-center justify-between rounded-[12px] bg-muted/40 px-3 py-2.5"
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            {row.categoryLabel}
                          </p>
                          <p className="text-muted-foreground">
                            {row.recordCount} paid expense(s)
                          </p>
                        </div>
                        <strong className="staynest-money text-sm font-bold text-foreground">
                          {formatMoney(row.totalAmount)}
                        </strong>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
                  Monthly Income vs Paid Expenses ({summary?.period.label})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {monthlySeries.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No financial activity recorded inside this reporting period.
                  </p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {monthlySeries.map((pt) => (
                      <div
                        key={pt.monthKey}
                        className="grid grid-cols-2 gap-2 rounded-[12px] border border-border px-3 py-2.5 sm:grid-cols-4"
                      >
                        <div>
                          <p className="text-muted-foreground">Month</p>
                          <p className="font-bold text-foreground">
                            {pt.monthLabel}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Income</p>
                          <p className="staynest-money font-bold text-emerald-700">
                            {formatMoney(pt.income)}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Paid Expenses</p>
                          <p className="staynest-money font-bold text-foreground">
                            {formatMoney(pt.expenses)}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Net Balance</p>
                          <p
                            className={`staynest-money font-bold ${
                              pt.netBalance >= 0
                                ? "text-primary"
                                : "text-destructive"
                            }`}
                          >
                            {formatMoney(pt.netBalance)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Linked Payments Drawer for Rent Obligation */}
      <Drawer
        open={viewingObligation !== null}
        onOpenChange={(open) => {
          if (!open) setViewingObligation(null);
        }}
      >
        <DrawerContent>
          {viewingObligation && (
            <div className="space-y-5">
              <DrawerHeader className="border-b border-border pb-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-primary">
                    {viewingObligation.bookingReference}
                  </span>
                  <StatusBadge status={viewingObligation.paymentStatus} />
                </div>
                <DrawerTitle className="text-xl">
                  {viewingObligation.guestName}
                </DrawerTitle>
                <DrawerDescription>
                  {viewingObligation.roomCategoryName} · Total payable{" "}
                  {formatMoney(viewingObligation.payableAmount)} · Outstanding{" "}
                  {formatMoney(viewingObligation.outstandingAmount)}
                </DrawerDescription>
              </DrawerHeader>

              {viewingObligation.outstandingAmount > 0 && (
                <Button
                  type="button"
                  className="w-full"
                  onClick={() => handleOpenRecordPayment(viewingObligation)}
                >
                  Record payment ({formatMoney(viewingObligation.outstandingAmount)}{" "}
                  remaining)
                </Button>
              )}

              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Linked Payment Receipts ({viewingObligation.linkedPayments.length})
                </p>
                {viewingObligation.linkedPayments.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No payment receipts have been recorded against this booking yet.
                  </p>
                ) : (
                  viewingObligation.linkedPayments.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-[14px] border border-border bg-card p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-primary">
                          {p.paymentReference}
                        </span>
                        <strong className="staynest-money text-emerald-700">
                          {formatMoney(p.amount)}
                        </strong>
                      </div>
                      <p className="mt-1 text-foreground">
                        {p.categoryLabel} · {p.paymentModeLabel}
                      </p>
                      <p className="text-muted-foreground">
                        {formatDateLabel(p.paymentDate)}
                        {p.externalReference ? ` · ${p.externalReference}` : ""}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </DrawerContent>
      </Drawer>

      <FinancePaymentDialog
        open={payDialogOpen}
        onOpenChange={setPayDialogOpen}
        propertyId={propertyId}
        propertyName={activeProperty?.name ?? "StayNest Property"}
        bookings={financeData?.allPropertyBookingsForPayment ?? []}
        obligations={obligations}
        paymentCategories={paymentCategories}
        paymentModes={paymentModes}
        preselectedObligation={payTargetObligation}
        onRecorded={handlePaymentRecorded}
      />

      <FinanceExpenseDialog
        open={expDialogOpen}
        onOpenChange={setExpDialogOpen}
        propertyId={propertyId}
        propertyName={activeProperty?.name ?? "StayNest Property"}
        expenseCategories={expenseCategories}
        paymentModes={paymentModes}
        editingExpense={editingExpense}
        onSaved={handleExpenseSaved}
      />
    </div>
  );
}
