"use client";

import * as React from "react";
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  BedDouble,
  Building2,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  Download,
  IndianRupee,
  Info,
  Package,
  Printer,
  ShieldAlert,
  Utensils,
  Wallet,
} from "lucide-react";
import { useOwnerContext } from "@/app/(owner)/admin/owner-context";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { useToast } from "@/components/feedback/toast";
import { FinanceChartCard } from "@/components/owner/finance-chart-card";
import {
  ReportBarChartCard,
  ReportDonutChartCard,
  ReportLineChartCard,
} from "@/components/owner/reports-charts";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
import { Pagination } from "@/components/tables/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  buildCsvContent,
  buildSafeReportFilename,
  REPORT_PERIOD_OPTIONS,
  reportsService,
  resolveReportDateRange,
  triggerCsvDownload,
  type OwnerReportsWorkspaceDto,
  type ReportBookingRowDto,
  type ReportCategoryKey,
  type ReportInventoryReconciliationRowDto,
  type ReportPeriodKey,
  type ReportResidentRowDto,
  type ReportRoomOccupancyRowDto,
  type ReportServiceRowDto,
} from "@/modules/reports";
import type {
  OwnerExpenseRecordDto,
  OwnerMealAttendanceDto,
  OwnerPaymentRecordDto,
} from "@/types/entities";

const TABLE_PAGE_SIZE = 5;

function paginateSlice<T>(items: T[], page: number, pageSize = TABLE_PAGE_SIZE) {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.max(1, Math.min(totalPages, page));
  const start = (safePage - 1) * pageSize;
  return {
    rows: items.slice(start, start + pageSize),
    meta: {
      page: safePage,
      pageSize,
      totalItems,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    },
  };
}

export function ReportsWorkspace() {
  const { selectedPropertyId } = useOwnerContext();
  return <ReportsWorkspaceContent key={selectedPropertyId} />;
}

function ReportsWorkspaceContent() {
  const { selectedPropertyId, properties } = useOwnerContext();
  const { notify } = useToast();

  const [category, setCategory] =
    React.useState<ReportCategoryKey>("OCCUPANCY");
  const [period, setPeriod] = React.useState<ReportPeriodKey>("THIS_MONTH");
  const [customDateFrom, setCustomDateFrom] = React.useState("2026-12-01");
  const [customDateTo, setCustomDateTo] = React.useState("2026-12-31");

  const [tablePage, setTablePage] = React.useState(1);
  const [bookingsSubTab, setBookingsSubTab] = React.useState<
    "bookings" | "residents"
  >("bookings");
  const [financeSubTab, setFinanceSubTab] = React.useState<
    "payments" | "expenses"
  >("payments");

  const [data, setData] = React.useState<OwnerReportsWorkspaceDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [reloadToken, setReloadToken] = React.useState(0);

  const activeProperty =
    properties.find((p) => p.id === selectedPropertyId) ?? properties[0];

  const clientRangeCheck = React.useMemo(
    () => resolveReportDateRange(period, customDateFrom, customDateTo),
    [period, customDateFrom, customDateTo],
  );

  React.useEffect(() => {
    let cancelled = false;
    async function loadReports() {
      if (!selectedPropertyId) return;
      if (!clientRangeCheck.ok) {
        return;
      }
      setIsLoading(true);
      setLoadError(null);
      try {
        const res = await reportsService.getOwnerReportsWorkspace({
          propertyId: selectedPropertyId,
          period,
          customDateFrom: period === "CUSTOM" ? customDateFrom : undefined,
          customDateTo: period === "CUSTOM" ? customDateTo : undefined,
        });
        if (cancelled) return;
        if (!res.success) {
          setLoadError(res.error.message);
          return;
        }
        if (res.data) {
          setData(res.data);
        }
      } catch {
        if (!cancelled) {
          setLoadError("Unable to compute analytics for this property right now.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadReports();
    return () => {
      cancelled = true;
    };
  }, [
    selectedPropertyId,
    period,
    customDateFrom,
    customDateTo,
    clientRangeCheck.ok,
    reloadToken,
  ]);

  const handleExportCsv = () => {
    if (!data) return;
    const { property, period: pInfo } = data;
    let headers: string[] = [];
    let rows: Array<Array<string | number | boolean | null | undefined>> = [];
    let slug = "report";

    if (category === "OCCUPANCY") {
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
      if (bookingsSubTab === "bookings") {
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
      } else {
        slug = "residents-snapshot";
        // Strict privacy rule: NO phone, NO email, NO DOB, NO address, NO emergency contact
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
      }
    } else if (category === "INCOME_EXPENSES") {
      if (data.incomeExpenses.isRestricted) {
        return;
      }
      if (financeSubTab === "payments") {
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
      } else {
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
      }
    } else if (category === "INVENTORY") {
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
      ]);
    } else if (category === "SERVICES") {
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
      if (!data.meals.mealsServiceEnabled) {
        notify({
          variant: "warning",
          title: "Meal service inactive",
          description: `Dining catering is currently disabled for ${property.name}.`,
        });
        return;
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
        att.subscriptionId ? "Active subscriber" : "Non-subscriber",
      ]);
    }

    const csv = buildCsvContent(headers, rows);
    const filename = buildSafeReportFilename(
      slug,
      property.code,
      pInfo.fromDate,
      pInfo.toDate,
    );
    triggerCsvDownload(filename, csv);
    notify({
      variant: "success",
      title: "CSV Report Exported",
      description: `Downloaded ${filename} (${rows.length} rows, privacy-safe fields only).`,
    });
  };

  // Column definitions (privacy-safe, read-only)
  const roomColumns: DataTableColumn<ReportRoomOccupancyRowDto>[] = [
    {
      key: "room",
      header: "Room",
      renderCell: (r) => (
        <div className="text-xs">
          <p className="font-semibold text-[#191B32]">{r.roomNo}</p>
          <p className="text-[#5B6074]">{r.floorLabel}</p>
        </div>
      ),
    },
    {
      key: "cat",
      header: "Category",
      renderCell: (r) => (
        <div className="text-xs">
          <p className="font-medium text-[#191B32]">{r.roomCategoryName}</p>
          <p className="text-[#5B6074]">
            {r.sharingLabel} • {r.coolingLabel}
          </p>
        </div>
      ),
    },
    {
      key: "beds",
      header: "Beds Breakdown",
      renderCell: (r) => (
        <span className="text-xs text-[#191B32]">
          {r.occupiedBeds} occ / {r.availableBeds} avail / {r.heldBeds} held /{" "}
          {r.blockedBeds} blocked ({r.totalBeds} total)
        </span>
      ),
    },
    {
      key: "pct",
      header: "Occupancy",
      renderCell: (r) => (
        <span className="font-heading text-sm font-bold text-[#191B32]">
          {r.occupancyPercent}%
        </span>
      ),
    },
    {
      key: "status",
      header: "Listing",
      renderCell: (r) => <StatusBadge status={r.listingStatus} />,
    },
  ];

  const bookingColumns: DataTableColumn<ReportBookingRowDto>[] = [
    {
      key: "ref",
      header: "Booking",
      renderCell: (b) => (
        <div className="text-xs">
          <span className="font-mono font-semibold text-[#4138C2]">
            {b.bookingReference}
          </span>
          <p className="font-semibold text-[#191B32]">{b.guestName}</p>
        </div>
      ),
    },
    {
      key: "cat",
      header: "Room Category",
      renderCell: (b) => (
        <span className="text-xs text-[#191B32]">{b.roomCategoryName}</span>
      ),
    },
    {
      key: "dates",
      header: "Created & Move-In",
      renderCell: (b) => (
        <div className="text-xs">
          <p className="text-[#191B32]">
            Created {formatDateLabel(b.createdDate)}
          </p>
          <p className="text-[#5B6074]">
            Move-in {formatDateLabel(b.moveInDate)}
          </p>
        </div>
      ),
    },
    {
      key: "rent",
      header: "Monthly Rent",
      renderCell: (b) => (
        <span className="text-xs font-semibold text-[#191B32]">
          {formatMoney(b.monthlyRent)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Lifecycle",
      renderCell: (b) => (
        <div className="flex flex-wrap gap-1">
          <StatusBadge status={b.bookingStatus} />
          <StatusBadge status={b.paymentStatus} />
        </div>
      ),
    },
  ];

  const residentColumns: DataTableColumn<ReportResidentRowDto>[] = [
    {
      key: "ref",
      header: "Resident (Privacy-Safe)",
      renderCell: (r) => (
        <div className="text-xs">
          <span className="font-mono font-semibold text-[#4138C2]">
            {r.residentReference}
          </span>
          <p className="font-semibold text-[#191B32]">{r.fullName}</p>
        </div>
      ),
    },
    {
      key: "room",
      header: "Category & Room",
      renderCell: (r) => (
        <div className="text-xs">
          <p className="font-medium text-[#191B32]">{r.roomCategoryName}</p>
          <p className="text-[#5B6074]">
            {r.assignedRoomNo ?? "Unassigned"} • {r.origin}
          </p>
        </div>
      ),
    },
    {
      key: "stay",
      header: "Stay Timeline",
      renderCell: (r) => (
        <div className="text-xs">
          <p>In {formatDateLabel(r.moveInDate)}</p>
          <p className="text-[#5B6074]">
            {r.expectedMoveOutDate
              ? `Out ${formatDateLabel(r.expectedMoveOutDate)}`
              : "No move-out date"}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (r) => <StatusBadge status={r.residentStatus} />,
    },
  ];

  const paymentColumns: DataTableColumn<OwnerPaymentRecordDto>[] = [
    {
      key: "ref",
      header: "Receipt",
      renderCell: (p) => (
        <div className="text-xs">
          <span className="font-mono font-semibold text-[#4138C2]">
            {p.paymentReference}
          </span>
          <p className="font-semibold text-[#191B32]">{p.payerName}</p>
        </div>
      ),
    },
    {
      key: "cat",
      header: "Category & Mode",
      renderCell: (p) => (
        <div className="text-xs">
          <p className="font-medium text-[#191B32]">{p.categoryLabel}</p>
          <p className="text-[#5B6074]">{p.paymentModeLabel}</p>
        </div>
      ),
    },
    {
      key: "date",
      header: "Payment Date",
      renderCell: (p) => (
        <span className="text-xs text-[#191B32]">
          {formatDateLabel(p.paymentDate)}
        </span>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      renderCell: (p) => (
        <span className="font-heading text-sm font-bold text-[#191B32]">
          {formatMoney(p.amount)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (p) => <StatusBadge status={p.recordedStatus} />,
    },
  ];

  const expenseColumns: DataTableColumn<OwnerExpenseRecordDto>[] = [
    {
      key: "ref",
      header: "Expense",
      renderCell: (e) => (
        <div className="text-xs">
          <span className="font-mono font-semibold text-[#4138C2]">
            {e.expenseReference}
          </span>
          <p className="font-semibold text-[#191B32]">{e.description}</p>
        </div>
      ),
    },
    {
      key: "cat",
      header: "Category",
      renderCell: (e) => (
        <span className="text-xs text-[#191B32]">{e.categoryLabel}</span>
      ),
    },
    {
      key: "date",
      header: "Date",
      renderCell: (e) => (
        <span className="text-xs text-[#191B32]">
          {formatDateLabel(e.expenseDate)}
        </span>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      renderCell: (e) => (
        <span className="font-heading text-sm font-bold text-[#191B32]">
          {formatMoney(e.amount)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (e) => <StatusBadge status={e.expenseStatus} />,
    },
  ];

  const inventoryColumns: DataTableColumn<ReportInventoryReconciliationRowDto>[] =
    [
      {
        key: "item",
        header: "Item",
        renderCell: (it) => (
          <div className="text-xs">
            <span className="font-mono font-semibold text-[#4138C2]">
              {it.sku}
            </span>
            <p className="font-semibold text-[#191B32]">{it.name}</p>
            <p className="text-[#5B6074]">{it.categoryLabel}</p>
          </div>
        ),
      },
      {
        key: "stock",
        header: "Current vs Ledger",
        renderCell: (it) => (
          <div className="text-xs">
            <p className="font-semibold text-[#191B32]">
              {it.currentStock} {it.unitLabel} (Ledger: {it.ledgerSum})
            </p>
            <p className="text-[#5B6074]">
              Reorder at {it.reorderLevel} {it.unitLabel}
            </p>
          </div>
        ),
      },
      {
        key: "reconcile",
        header: "Reconciliation",
        renderCell: (it) => (
          <Badge variant={it.isReconciled ? "success" : "danger"}>
            {it.isReconciled ? "Reconciled" : "Mismatch"}
          </Badge>
        ),
      },
      {
        key: "status",
        header: "Stock Status",
        renderCell: (it) => <StatusBadge status={it.stockStatus} />,
      },
    ];

  const serviceColumns: DataTableColumn<ReportServiceRowDto>[] = [
    {
      key: "req",
      header: "Request",
      renderCell: (sr) => (
        <div className="text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono font-semibold text-[#4138C2]">
              {sr.requestReference}
            </span>
            {sr.isOverdue ? <Badge variant="danger">Overdue</Badge> : null}
          </div>
          <p className="font-semibold text-[#191B32]">{sr.title}</p>
          <p className="text-[#5B6074]">{sr.categoryLabel}</p>
        </div>
      ),
    },
    {
      key: "context",
      header: "Room & Staff",
      renderCell: (sr) => (
        <div className="text-xs">
          <p className="font-medium text-[#191B32]">
            {sr.roomNo ?? "Common area"}
            {sr.residentName ? ` • ${sr.residentName}` : ""}
          </p>
          <p className="text-[#5B6074]">
            {sr.assignedStaffName ?? "Unassigned"}
          </p>
        </div>
      ),
    },
    {
      key: "dates",
      header: "Reported & Target",
      renderCell: (sr) => (
        <div className="text-xs">
          <p>{formatDateLabel(sr.reportedDate)}</p>
          <p className="text-[#5B6074]">
            {sr.targetResolutionDate
              ? `Due ${formatDateLabel(sr.targetResolutionDate)}`
              : "No SLA target"}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Priority & Status",
      renderCell: (sr) => (
        <div className="flex flex-wrap gap-1">
          <StatusBadge status={`PRIORITY_${sr.priority}`} showDot={false} />
          <StatusBadge
            status={sr.status === "NEW" ? "NEW_REQUEST" : sr.status}
          />
        </div>
      ),
    },
  ];

  const attendanceColumns: DataTableColumn<OwnerMealAttendanceDto>[] = [
    {
      key: "att",
      header: "Attendance Log",
      renderCell: (a) => (
        <div className="text-xs">
          <span className="font-mono font-semibold text-[#4138C2]">
            {a.attendanceReference}
          </span>
          <p className="font-semibold text-[#191B32]">{a.residentName}</p>
          <p className="text-[#5B6074]">
            {a.residentReference}
            {a.assignedRoomNo ? ` • ${a.assignedRoomNo}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "slot",
      header: "Date & Slot",
      renderCell: (a) => (
        <div className="text-xs">
          <p className="font-medium text-[#191B32]">
            {formatDateLabel(a.attendanceDate)}
          </p>
          <p className="text-[#5B6074]">{a.slotLabel}</p>
        </div>
      ),
    },
    {
      key: "sub",
      header: "Subscription Link",
      renderCell: (a) => (
        <span className="text-xs text-[#5B6074]">
          {a.subscriptionId ? "Active subscriber" : "Non-subscriber"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (a) => <StatusBadge status={a.status} />,
    },
  ];

  const roomPage = paginateSlice(data?.occupancy.roomRows ?? [], tablePage);
  const bookingPage = paginateSlice(
    data?.bookingsResidents.bookingRows ?? [],
    tablePage,
  );
  const residentPage = paginateSlice(
    data?.bookingsResidents.residentRows ?? [],
    tablePage,
  );
  const payPage = paginateSlice(data?.incomeExpenses.paymentRows ?? [], tablePage);
  const expPage = paginateSlice(data?.incomeExpenses.expenseRows ?? [], tablePage);
  const invPage = paginateSlice(
    data?.inventory.reconciliationRows ?? [],
    tablePage,
  );
  const srvPage = paginateSlice(data?.services.requestRows ?? [], tablePage);
  const mealPage = paginateSlice(data?.meals.attendanceRows ?? [], tablePage);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E4E3EA] bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-[#191B32]">
              Reports &amp; Analytics
            </h1>
            {activeProperty ? (
              <Badge variant="lilac">
                <Building2 className="mr-1 h-3 w-3" />
                {activeProperty.name} ({activeProperty.code})
              </Badge>
            ) : null}
            <Badge variant="neutral">Demo Analytics (Read-Only)</Badge>
          </div>
          <p className="text-sm text-[#5B6074]">
            Reconciled operational reports computed strictly from {activeProperty?.name ?? "property"} repository records. Snapshot vs date-filtered scopes are clearly labeled.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer className="mr-1.5 h-3.5 w-3.5" />
            Print View
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={
              !data ||
              !clientRangeCheck.ok ||
              (category === "INCOME_EXPENSES" &&
                Boolean(data.incomeExpenses.isRestricted))
            }
            onClick={handleExportCsv}
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Period Filter Bar */}
      <Card className="border-[#E4E3EA] print:hidden">
        <CardContent className="space-y-3 pt-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1">
                <label
                  htmlFor="rpt-period-select"
                  className="text-xs font-medium text-[#5B6074]"
                >
                  Reporting Period
                </label>
                <Select
                  value={period}
                  onValueChange={(v) => {
                    setPeriod(v as ReportPeriodKey);
                    setTablePage(1);
                  }}
                >
                  <SelectTrigger
                    id="rpt-period-select"
                    aria-label="Reporting period"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REPORT_PERIOD_OPTIONS.map((opt) => (
                      <SelectItem key={opt.key} value={opt.key}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {period === "CUSTOM" ? (
                <>
                  <div className="space-y-1">
                    <label
                      htmlFor="rpt-custom-from"
                      className="text-xs font-medium text-[#5B6074]"
                    >
                      Custom Start Date
                    </label>
                    <Input
                      id="rpt-custom-from"
                      type="date"
                      value={customDateFrom}
                      onChange={(e) => {
                        setCustomDateFrom(e.target.value);
                        setTablePage(1);
                      }}
                      aria-label="Custom report start date"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="rpt-custom-to"
                      className="text-xs font-medium text-[#5B6074]"
                    >
                      Custom End Date
                    </label>
                    <Input
                      id="rpt-custom-to"
                      type="date"
                      value={customDateTo}
                      onChange={(e) => {
                        setCustomDateTo(e.target.value);
                        setTablePage(1);
                      }}
                      aria-label="Custom report end date"
                    />
                  </div>
                </>
              ) : null}
            </div>

            {data ? (
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] px-3 py-2 text-xs text-[#191B32]">
                <CalendarRange className="h-4 w-4 text-[#4138C2]" />
                <span>
                  Active window:{" "}
                  <strong>
                    {data.period.fromDate} → {data.period.toDate}
                  </strong>
                </span>
              </div>
            ) : null}
          </div>

          {!clientRangeCheck.ok ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p>{clientRangeCheck.error}</p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {loadError ? (
        <ErrorState
          title="Could not load analytics report"
          message={loadError}
          onRetry={() => setReloadToken((n) => n + 1)}
        />
      ) : isLoading && !data ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : data ? (
        <Tabs
          value={category}
          onValueChange={(v) => {
            setCategory(v as ReportCategoryKey);
            setTablePage(1);
          }}
          className="space-y-5"
        >
          <TabsList className="flex flex-wrap print:hidden">
            <TabsTrigger value="OCCUPANCY">Occupancy &amp; Rooms</TabsTrigger>
            <TabsTrigger value="BOOKINGS_RESIDENTS">
              Bookings &amp; Residents
            </TabsTrigger>
            <TabsTrigger value="INCOME_EXPENSES">
              Income &amp; Expenses
            </TabsTrigger>
            <TabsTrigger value="INVENTORY">Inventory</TabsTrigger>
            <TabsTrigger value="SERVICES">
              Services &amp; Maintenance
            </TabsTrigger>
            <TabsTrigger value="MEALS">Meals &amp; Dining</TabsTrigger>
          </TabsList>

          {/* ============================================================== */}
          {/* 1. OCCUPANCY & ROOMS                                            */}
          {/* ============================================================== */}
          <TabsContent value="OCCUPANCY" className="space-y-5">
            <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs text-indigo-950">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4138C2]" />
              <p>
                <strong>{data.occupancy.scopeLabel}:</strong>{" "}
                {data.occupancy.snapshotNote}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                    Total Physical Rooms
                    <BedDouble className="h-3.5 w-3.5 text-[#4138C2]" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-[#191B32]">
                    {data.occupancy.totalRooms}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    {data.occupancy.publishedRooms} published ·{" "}
                    {data.occupancy.draftOrUnlistedRooms} draft/unlisted
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                    Occupancy Rate
                    <BarChart3 className="h-3.5 w-3.5 text-emerald-600" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-[#191B32]">
                    {data.occupancy.occupancyPercent}%
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    {data.occupancy.occupiedBeds} occupied of{" "}
                    {data.occupancy.totalBedCapacity} beds
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="text-xs font-medium text-[#5B6074]">
                    Available Beds
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-emerald-700">
                    {data.occupancy.availableBeds}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    Ready for allocation
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="text-xs font-medium text-[#5B6074]">
                    Held / Blocked Beds
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-[#191B32]">
                    {data.occupancy.heldBeds + data.occupancy.blockedBeds}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    {data.occupancy.heldBeds} held · {data.occupancy.blockedBeds}{" "}
                    blocked (excluded from occupied)
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <ReportBarChartCard
                title="Bed Distribution by Room Category"
                subtitle="Occupied vs available beds across property categories"
                badgeLabel="Current Snapshot"
                ariaLabel="Bed distribution by room category bar chart"
                data={data.occupancy.byRoomCategory}
                xKey="categoryName"
                series={[
                  { dataKey: "occupiedBeds", name: "Occupied", color: "#4138C2" },
                  {
                    dataKey: "availableBeds",
                    name: "Available",
                    color: "#10B981",
                  },
                ]}
              />

              <ReportDonutChartCard
                title="Live Bed State Breakdown"
                subtitle="Strict distinction between Occupied, Available, Held & Blocked"
                badgeLabel="Bed Capacity"
                ariaLabel="Live bed state breakdown donut chart"
                slices={[
                  {
                    label: "Occupied",
                    value: data.occupancy.occupiedBeds,
                    color: "#4138C2",
                  },
                  {
                    label: "Available",
                    value: data.occupancy.availableBeds,
                    color: "#10B981",
                  },
                  {
                    label: "Held",
                    value: data.occupancy.heldBeds,
                    color: "#F59E0B",
                  },
                  {
                    label: "Blocked",
                    value: data.occupancy.blockedBeds,
                    color: "#EF4444",
                  },
                ]}
              />
            </div>

            <div className="space-y-3">
              <div className="hidden lg:block">
                <DataTable
                  columns={roomColumns}
                  data={roomPage.rows}
                  getRowKey={(r) => r.id}
                />
              </div>
              <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                {roomPage.rows.map((r) => (
                  <Card key={r.id} className="border-[#E4E3EA]">
                    <CardContent className="space-y-1.5 pt-4 text-xs">
                      <div className="flex items-center justify-between">
                        <strong className="text-sm text-[#191B32]">
                          {r.roomNo} ({r.floorLabel})
                        </strong>
                        <StatusBadge status={r.listingStatus} />
                      </div>
                      <p className="text-[#5B6074]">{r.roomCategoryName}</p>
                      <p className="font-semibold text-[#191B32]">
                        {r.occupiedBeds}/{r.totalBeds} beds occupied (
                        {r.occupancyPercent}%)
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <Pagination meta={roomPage.meta} onPageChange={setTablePage} />
            </div>
          </TabsContent>

          {/* ============================================================== */}
          {/* 2. BOOKINGS & RESIDENTS                                         */}
          {/* ============================================================== */}
          <TabsContent value="BOOKINGS_RESIDENTS" className="space-y-5">
            <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs text-indigo-950">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4138C2]" />
              <p>
                <strong>{data.bookingsResidents.bookingsScopeLabel}:</strong>{" "}
                {data.bookingsResidents.residentsSnapshotNote}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="text-xs font-medium text-[#5B6074]">
                    Bookings Created (Period)
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-[#191B32]">
                    {data.bookingsResidents.totalBookingsInPeriod}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    {data.bookingsResidents.confirmedBookingsInPeriod} confirmed ·{" "}
                    {data.bookingsResidents.checkInsInPeriod} checked in
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="text-xs font-medium text-[#5B6074]">
                    Public Inquiries (Period)
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-[#191B32]">
                    {data.bookingsResidents.inquiriesInPeriod}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    {data.bookingsResidents.convertedInquiriesInPeriod}{" "}
                    converted to bookings
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="text-xs font-medium text-[#5B6074]">
                    Active Residents (Snapshot)
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-emerald-700">
                    {data.bookingsResidents.activeResidents}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    {data.bookingsResidents.reservedResidents} reserved ·{" "}
                    {data.bookingsResidents.noticePeriodResidents} notice
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="text-xs font-medium text-[#5B6074]">
                    Move-Ins &amp; Cancellations
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-[#191B32]">
                    {data.bookingsResidents.moveInsInPeriod}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    move-ins in period ·{" "}
                    {data.bookingsResidents.cancelledOrRejectedInPeriod}{" "}
                    cancelled/rejected
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <ReportLineChartCard
                title="Created Bookings & Inquiries Trend"
                subtitle="By creation date in selected window"
                badgeLabel={data.period.label}
                ariaLabel="Created bookings and inquiries trend line chart"
                data={data.bookingsResidents.bookingsTrendByDate}
                xKey="label"
                series={[
                  {
                    dataKey: "bookingsCreated",
                    name: "Bookings Created",
                    color: "#4138C2",
                  },
                  {
                    dataKey: "inquiriesCreated",
                    name: "Inquiries Received",
                    color: "#10B981",
                  },
                ]}
              />

              <ReportBarChartCard
                title="Operational Residents by Category"
                subtitle="Active, Reserved, and Notice Period snapshot"
                badgeLabel="Resident Snapshot"
                ariaLabel="Operational residents by category bar chart"
                data={data.bookingsResidents.residentsByCategory}
                xKey="categoryName"
                series={[
                  { dataKey: "activeCount", name: "Active", color: "#4138C2" },
                  {
                    dataKey: "reservedCount",
                    name: "Reserved",
                    color: "#6E67D6",
                  },
                  {
                    dataKey: "noticeCount",
                    name: "Notice Period",
                    color: "#F59E0B",
                  },
                ]}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-[#E4E3EA] bg-white p-1">
                <Button
                  type="button"
                  size="sm"
                  variant={bookingsSubTab === "bookings" ? "primary" : "ghost"}
                  onClick={() => {
                    setBookingsSubTab("bookings");
                    setTablePage(1);
                  }}
                >
                  Bookings ({data.bookingsResidents.bookingRows.length})
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={bookingsSubTab === "residents" ? "primary" : "ghost"}
                  onClick={() => {
                    setBookingsSubTab("residents");
                    setTablePage(1);
                  }}
                >
                  Residents Snapshot ({data.bookingsResidents.residentRows.length})
                </Button>
              </div>
              <span className="text-xs text-[#5B6074]">
                Private phones and emergency contacts are omitted from reports and CSV exports.
              </span>
            </div>

            {bookingsSubTab === "bookings" ? (
              bookingPage.rows.length === 0 ? (
                <Card className="border-[#E4E3EA]">
                  <CardContent className="py-10 text-center text-sm text-[#5B6074]">
                    No bookings created in {data.period.label}.
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  <div className="hidden lg:block">
                    <DataTable
                      columns={bookingColumns}
                      data={bookingPage.rows}
                      getRowKey={(b) => b.id}
                    />
                  </div>
                  <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                    {bookingPage.rows.map((b) => (
                      <Card key={b.id} className="border-[#E4E3EA]">
                        <CardContent className="space-y-2 pt-4 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold text-[#4138C2]">
                              {b.bookingReference}
                            </span>
                            <StatusBadge status={b.bookingStatus} />
                          </div>
                          <p className="font-semibold text-[#191B32]">
                            {b.guestName} · {b.roomCategoryName}
                          </p>
                          <p className="text-[#5B6074]">
                            Move-in {formatDateLabel(b.moveInDate)} ·{" "}
                            {formatMoney(b.monthlyRent)}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  <Pagination
                    meta={bookingPage.meta}
                    onPageChange={setTablePage}
                  />
                </div>
              )
            ) : (
              <div className="space-y-3">
                <div className="hidden lg:block">
                  <DataTable
                    columns={residentColumns}
                    data={residentPage.rows}
                    getRowKey={(r) => r.id}
                  />
                </div>
                <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                  {residentPage.rows.map((r) => (
                    <Card key={r.id} className="border-[#E4E3EA]">
                      <CardContent className="space-y-2 pt-4 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-[#4138C2]">
                            {r.residentReference}
                          </span>
                          <StatusBadge status={r.residentStatus} />
                        </div>
                        <p className="font-semibold text-[#191B32]">
                          {r.fullName} ({r.assignedRoomNo ?? "Unassigned"})
                        </p>
                        <p className="text-[#5B6074]">{r.roomCategoryName}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                <Pagination
                  meta={residentPage.meta}
                  onPageChange={setTablePage}
                />
              </div>
            )}
          </TabsContent>

          {/* ============================================================== */}
          {/* 3. INCOME & EXPENSES                                            */}
          {/* ============================================================== */}
          <TabsContent value="INCOME_EXPENSES" className="space-y-5">
            {data.incomeExpenses.isRestricted ? (
              <Card className="border-amber-200 bg-amber-50/70">
                <CardContent className="flex items-start gap-3 pt-5 text-sm text-amber-950">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {data.incomeExpenses.scopeLabel}
                    </p>
                    <p className="text-xs text-amber-900">
                      {data.incomeExpenses.restrictedReason ??
                        data.incomeExpenses.depositNotice}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <>
            <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs text-indigo-950">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4138C2]" />
              <p>
                <strong>{data.incomeExpenses.scopeLabel}:</strong>{" "}
                {data.incomeExpenses.depositNotice}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                    Total Collections
                    <IndianRupee className="h-3.5 w-3.5 text-[#4138C2]" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-[#191B32]">
                    {formatMoney(data.incomeExpenses.totalIncomeCollected)}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    Rent {formatMoney(data.incomeExpenses.rentCollected)} ·
                    Deposit {formatMoney(data.incomeExpenses.depositCollected)}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                    Paid Expenses
                    <Wallet className="h-3.5 w-3.5 text-slate-700" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-[#191B32]">
                    {formatMoney(data.incomeExpenses.totalExpensesPaid)}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    {formatMoney(data.incomeExpenses.pendingExpensesTotal)}{" "}
                    pending ({data.incomeExpenses.pendingExpensesCount} unpaid)
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="text-xs font-medium text-[#5B6074]">
                    Net Operating Balance
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-emerald-700">
                    {formatMoney(data.incomeExpenses.netOperatingBalance)}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    Collections minus paid expenses
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="text-xs font-medium text-[#5B6074]">
                    Outstanding Rent (Live)
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-amber-700">
                    {formatMoney(data.incomeExpenses.outstandingRentTotal)}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    {data.incomeExpenses.unpaidObligationsCount} active
                    unsettled bookings
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <FinanceChartCard
                periodLabel={data.period.label}
                data={data.incomeExpenses.monthlySeries}
              />
              <ReportDonutChartCard
                title="Collections by Payment Mode"
                subtitle="Recorded receipts only"
                badgeLabel={data.period.label}
                ariaLabel="Collections by payment mode donut chart"
                slices={data.incomeExpenses.collectionsByMode.map((m) => ({
                  label: `${m.modeLabel} (${formatMoney(m.totalAmount)})`,
                  value: m.totalAmount,
                }))}
              />
            </div>

            <div className="inline-flex rounded-xl border border-[#E4E3EA] bg-white p-1">
              <Button
                type="button"
                size="sm"
                variant={financeSubTab === "payments" ? "primary" : "ghost"}
                onClick={() => {
                  setFinanceSubTab("payments");
                  setTablePage(1);
                }}
              >
                Recorded Payments ({data.incomeExpenses.paymentRows.length})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={financeSubTab === "expenses" ? "primary" : "ghost"}
                onClick={() => {
                  setFinanceSubTab("expenses");
                  setTablePage(1);
                }}
              >
                Property Expenses ({data.incomeExpenses.expenseRows.length})
              </Button>
            </div>

            {financeSubTab === "payments" ? (
              payPage.rows.length === 0 ? (
                <Card className="border-[#E4E3EA]">
                  <CardContent className="py-10 text-center text-sm text-[#5B6074]">
                    No payment receipts recorded in {data.period.label}.
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  <div className="hidden lg:block">
                    <DataTable
                      columns={paymentColumns}
                      data={payPage.rows}
                      getRowKey={(p) => p.id}
                    />
                  </div>
                  <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                    {payPage.rows.map((p) => (
                      <Card key={p.id} className="border-[#E4E3EA]">
                        <CardContent className="space-y-1.5 pt-4 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold text-[#4138C2]">
                              {p.paymentReference}
                            </span>
                            <StatusBadge status={p.recordedStatus} />
                          </div>
                          <p className="font-semibold text-[#191B32]">
                            {p.payerName} · {formatMoney(p.amount)}
                          </p>
                          <p className="text-[#5B6074]">
                            {p.categoryLabel} · {p.paymentModeLabel} ·{" "}
                            {formatDateLabel(p.paymentDate)}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  <Pagination meta={payPage.meta} onPageChange={setTablePage} />
                </div>
              )
            ) : expPage.rows.length === 0 ? (
              <Card className="border-[#E4E3EA]">
                <CardContent className="py-10 text-center text-sm text-[#5B6074]">
                  No property expenses logged in {data.period.label}.
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                <div className="hidden lg:block">
                  <DataTable
                    columns={expenseColumns}
                    data={expPage.rows}
                    getRowKey={(e) => e.id}
                  />
                </div>
                <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                  {expPage.rows.map((e) => (
                    <Card key={e.id} className="border-[#E4E3EA]">
                      <CardContent className="space-y-1.5 pt-4 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-[#4138C2]">
                            {e.expenseReference}
                          </span>
                          <StatusBadge status={e.expenseStatus} />
                        </div>
                        <p className="font-semibold text-[#191B32]">
                          {e.description} · {formatMoney(e.amount)}
                        </p>
                        <p className="text-[#5B6074]">
                          {e.categoryLabel} · {formatDateLabel(e.expenseDate)}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                <Pagination meta={expPage.meta} onPageChange={setTablePage} />
              </div>
            )}
              </>
            )}
          </TabsContent>

          {/* ============================================================== */}
          {/* 4. INVENTORY                                                    */}
          {/* ============================================================== */}
          <TabsContent value="INVENTORY" className="space-y-5">
            <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs text-indigo-950">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4138C2]" />
              <p>{data.inventory.stockSnapshotNote}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                    Inventory Items
                    <Package className="h-3.5 w-3.5 text-[#4138C2]" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-[#191B32]">
                    {data.inventory.totalItems}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    {data.inventory.reconciledItemsCount} ledger-reconciled (
                    {data.inventory.mismatchedItemsCount} mismatch)
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="text-xs font-medium text-[#5B6074]">
                    Low / Out of Stock
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-amber-700">
                    {data.inventory.lowStockCount + data.inventory.outOfStockCount}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    {data.inventory.lowStockCount} low ·{" "}
                    {data.inventory.outOfStockCount} out of stock
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="text-xs font-medium text-[#5B6074]">
                    Period Movements
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-[#191B32]">
                    {data.inventory.periodMovementsCount}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    +{data.inventory.stockInUnitsInPeriod} in · −
                    {data.inventory.stockOutUnitsInPeriod} out
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="text-xs font-medium text-[#5B6074]">
                    Costed Stock Value
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-[#191B32]">
                    {data.inventory.costedStockValue !== null
                      ? formatMoney(data.inventory.costedStockValue)
                      : "N/A"}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    Separate from Finance expenses
                  </p>
                </CardContent>
              </Card>
            </div>

            <ReportBarChartCard
              title="Items & Quantity Units by Category"
              subtitle="Current stock counts grouped by Dynamic Master category"
              badgeLabel="Current Stock Snapshot"
              ariaLabel="Inventory stock by category bar chart"
              data={data.inventory.stockByCategory}
              xKey="categoryLabel"
              series={[
                {
                  dataKey: "totalQuantityUnits",
                  name: "Stock Units",
                  color: "#4138C2",
                },
                {
                  dataKey: "lowOrOutCount",
                  name: "Low / Out Items",
                  color: "#EF4444",
                },
              ]}
            />

            <div className="space-y-3">
              <div className="hidden lg:block">
                <DataTable
                  columns={inventoryColumns}
                  data={invPage.rows}
                  getRowKey={(r) => r.id}
                />
              </div>
              <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                {invPage.rows.map((it) => (
                  <Card key={it.id} className="border-[#E4E3EA]">
                    <CardContent className="space-y-1.5 pt-4 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-[#4138C2]">
                          {it.sku}
                        </span>
                        <StatusBadge status={it.stockStatus} />
                      </div>
                      <p className="font-semibold text-[#191B32]">{it.name}</p>
                      <p className="text-[#5B6074]">
                        {it.currentStock} {it.unitLabel} (Ledger: {it.ledgerSum})
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <Pagination meta={invPage.meta} onPageChange={setTablePage} />
            </div>
          </TabsContent>

          {/* ============================================================== */}
          {/* 5. SERVICES & MAINTENANCE                                       */}
          {/* ============================================================== */}
          <TabsContent value="SERVICES" className="space-y-5">
            <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs text-indigo-950">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4138C2]" />
              <p>
                <strong>{data.services.scopeLabel}:</strong> Overdue counts include unresolved requests (`New`, `Assigned`, `In Progress`, `On Hold`) with an explicit target date earlier than today; `Resolved`, `Closed`, and `Cancelled` tickets are excluded.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                    Total Requests (Period)
                    <ClipboardList className="h-3.5 w-3.5 text-[#4138C2]" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-[#191B32]">
                    {data.services.totalRequestsInPeriod}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    {data.services.newCount} new · {data.services.inProgressCount}{" "}
                    in progress
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                    Resolved &amp; Closed
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-emerald-700">
                    {data.services.resolvedCount +
                      data.services.closedAndCancelledCount}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    {data.services.resolvedCount} resolved ·{" "}
                    {data.services.closedAndCancelledCount} closed/cancelled
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                    High / Urgent Unresolved
                    <ShieldAlert className="h-3.5 w-3.5 text-orange-600" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-[#191B32]">
                    {data.services.highUrgentUnresolvedCount}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    Active high/urgent backlog
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E4E3EA]">
                <CardHeader className="pb-1.5 pt-3.5">
                  <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                    Overdue Unresolved
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3.5">
                  <p className="font-heading text-2xl font-bold text-rose-700">
                    {data.services.overdueUnresolvedCount}
                  </p>
                  <p className="text-xs text-[#5B6074]">
                    Past target resolution date
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <ReportBarChartCard
                title="Requests by Service Category"
                subtitle="Total logged vs active unresolved tickets"
                badgeLabel={data.period.label}
                ariaLabel="Service requests by category bar chart"
                data={data.services.byCategory}
                xKey="categoryLabel"
                series={[
                  { dataKey: "total", name: "Total Reported", color: "#4138C2" },
                  {
                    dataKey: "unresolved",
                    name: "Unresolved",
                    color: "#F59E0B",
                  },
                ]}
              />

              <ReportDonutChartCard
                title="Requests by Lifecycle Status"
                subtitle="Distribution inside selected reporting period"
                badgeLabel={data.period.label}
                ariaLabel="Service requests by status donut chart"
                slices={data.services.byStatus.map((s) => ({
                  label: s.label,
                  value: s.count,
                }))}
              />
            </div>

            {srvPage.rows.length === 0 ? (
              <Card className="border-[#E4E3EA]">
                <CardContent className="py-10 text-center text-sm text-[#5B6074]">
                  No service requests reported in {data.period.label}.
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                <div className="hidden lg:block">
                  <DataTable
                    columns={serviceColumns}
                    data={srvPage.rows}
                    getRowKey={(r) => r.id}
                  />
                </div>
                <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                  {srvPage.rows.map((sr) => (
                    <Card key={sr.id} className="border-[#E4E3EA]">
                      <CardContent className="space-y-1.5 pt-4 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-[#4138C2]">
                            {sr.requestReference}
                          </span>
                          <StatusBadge
                            status={
                              sr.status === "NEW" ? "NEW_REQUEST" : sr.status
                            }
                          />
                        </div>
                        <p className="font-semibold text-[#191B32]">
                          {sr.title}
                        </p>
                        <p className="text-[#5B6074]">
                          {sr.categoryLabel} · Reported{" "}
                          {formatDateLabel(sr.reportedDate)}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                <Pagination meta={srvPage.meta} onPageChange={setTablePage} />
              </div>
            )}
          </TabsContent>

          {/* ============================================================== */}
          {/* 6. MEALS & DINING                                               */}
          {/* ============================================================== */}
          <TabsContent value="MEALS" className="space-y-5">
            {!data.meals.mealsServiceEnabled ? (
              <Card className="border-[#E4E3EA]">
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <Utensils className="h-8 w-8 text-[#5B6074]" />
                  <h2 className="mt-3 font-heading text-base font-semibold text-[#191B32]">
                    In-house meal service is disabled for {data.property.name}
                  </h2>
                  <p className="mt-1 max-w-md text-xs text-[#5B6074]">
                    Reports do not fabricate menu counts, active subscriptions, or dining attendance when catering is turned off in `/admin/meals`.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs text-indigo-950">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4138C2]" />
                  <p>
                    <strong>{data.meals.scopeLabel}:</strong> Meal attendance figures use only explicit attendance logs (`PRESENT`, `SKIPPED`, `GUEST_MEAL`). Active subscriptions never auto-generate meal attendance, and draft schedules are excluded from published meal counts.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <Card className="border-[#E4E3EA]">
                    <CardHeader className="pb-1.5 pt-3.5">
                      <CardTitle className="text-xs font-medium text-[#5B6074]">
                        Active Plans &amp; Subs
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pb-3.5">
                      <p className="font-heading text-2xl font-bold text-[#191B32]">
                        {data.meals.activeSubscriptionsCount}
                      </p>
                      <p className="text-xs text-[#5B6074]">
                        active subs · {data.meals.activePlansCount} plans (
                        {data.meals.pausedSubscriptionsCount} paused)
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-[#E4E3EA]">
                    <CardHeader className="pb-1.5 pt-3.5">
                      <CardTitle className="text-xs font-medium text-[#5B6074]">
                        Published Menus (Period)
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pb-3.5">
                      <p className="font-heading text-2xl font-bold text-[#191B32]">
                        {data.meals.publishedMealsInPeriod}
                      </p>
                      <p className="text-xs text-[#5B6074]">
                        {data.meals.draftMealsInPeriod} drafts excluded from
                        public
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-[#E4E3EA]">
                    <CardHeader className="pb-1.5 pt-3.5">
                      <CardTitle className="text-xs font-medium text-[#5B6074]">
                        Explicit Attendance Logs
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pb-3.5">
                      <p className="font-heading text-2xl font-bold text-emerald-700">
                        {data.meals.presentCountInPeriod}
                      </p>
                      <p className="text-xs text-[#5B6074]">
                        present of {data.meals.attendanceTotalInPeriod} logged
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-[#E4E3EA]">
                    <CardHeader className="pb-1.5 pt-3.5">
                      <CardTitle className="text-xs font-medium text-[#5B6074]">
                        Skipped &amp; Guest Meals
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pb-3.5">
                      <p className="font-heading text-2xl font-bold text-[#191B32]">
                        {data.meals.skippedCountInPeriod +
                          data.meals.guestMealCountInPeriod}
                      </p>
                      <p className="text-xs text-[#5B6074]">
                        {data.meals.skippedCountInPeriod} skipped ·{" "}
                        {data.meals.guestMealCountInPeriod} guest meals
                      </p>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <ReportBarChartCard
                    title="Logged Attendance by Meal Slot"
                    subtitle="Present vs Skipped servings logged"
                    badgeLabel={data.period.label}
                    ariaLabel="Meal attendance by slot bar chart"
                    data={data.meals.attendanceBySlot}
                    xKey="slotLabel"
                    series={[
                      {
                        dataKey: "presentCount",
                        name: "Present",
                        color: "#10B981",
                      },
                      {
                        dataKey: "skippedCount",
                        name: "Skipped",
                        color: "#5B6074",
                      },
                      {
                        dataKey: "guestMealCount",
                        name: "Guest Meal",
                        color: "#4138C2",
                      },
                    ]}
                  />

                  <ReportLineChartCard
                    title="Daily Meal Attendance Trend"
                    subtitle="Explicit dining logs recorded per date"
                    badgeLabel={data.period.label}
                    ariaLabel="Daily meal attendance trend line chart"
                    data={data.meals.attendanceTrendByDate}
                    xKey="label"
                    series={[
                      {
                        dataKey: "present",
                        name: "Present",
                        color: "#10B981",
                      },
                      {
                        dataKey: "skipped",
                        name: "Skipped",
                        color: "#F59E0B",
                      },
                    ]}
                  />
                </div>

                {mealPage.rows.length === 0 ? (
                  <Card className="border-[#E4E3EA]">
                    <CardContent className="py-10 text-center text-sm text-[#5B6074]">
                      No explicit meal attendance records logged in{" "}
                      {data.period.label}.
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    <div className="hidden lg:block">
                      <DataTable
                        columns={attendanceColumns}
                        data={mealPage.rows}
                        getRowKey={(a) => a.id}
                      />
                    </div>
                    <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                      {mealPage.rows.map((a) => (
                        <Card key={a.id} className="border-[#E4E3EA]">
                          <CardContent className="space-y-1.5 pt-4 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-mono font-semibold text-[#4138C2]">
                                {a.attendanceReference}
                              </span>
                              <StatusBadge status={a.status} />
                            </div>
                            <p className="font-semibold text-[#191B32]">
                              {a.residentName} ({a.residentReference})
                            </p>
                            <p className="text-[#5B6074]">
                              {formatDateLabel(a.attendanceDate)} · {a.slotLabel}
                            </p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                    <Pagination
                      meta={mealPage.meta}
                      onPageChange={setTablePage}
                    />
                  </div>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      ) : null}
    </div>
  );
}
