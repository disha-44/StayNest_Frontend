"use client";

import * as React from "react";
import { Info, Lock, ReceiptText, Wallet } from "lucide-react";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateLabel, formatWholeMoney } from "@/lib/utils/format";
import {
  residentPortalService,
  type ResidentPaymentRecordDto,
  type ResidentPaymentsWorkspaceDto,
} from "@/modules/residents";

export function ResidentPaymentsView() {
  const [data, setData] = React.useState<ResidentPaymentsWorkspaceDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);

  const loadPayments = React.useCallback(async () => {
    const res = await residentPortalService.getPaymentsWorkspace();
    if (!res.success) {
      setErrorMessage(res.error.message);
      setRequestId(res.requestId);
      setIsLoading(false);
      return;
    }
    setErrorMessage(null);
    setData(res.data);
    setRequestId(res.requestId);
    setIsLoading(false);
  }, []);

  React.useEffect(() => {
    let active = true;
    async function init() {
      const res = await residentPortalService.getPaymentsWorkspace();
      if (!active) return;
      if (!res.success) {
        setErrorMessage(res.error.message);
        setRequestId(res.requestId);
        setIsLoading(false);
        return;
      }
      setErrorMessage(null);
      setData(res.data);
      setRequestId(res.requestId);
      setIsLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  if (isLoading && !data) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <CardSkeleton />
      </div>
    );
  }

  if (errorMessage || !data) {
    return (
      <ErrorState
        message={errorMessage ?? "Unable to load resident payment history."}
        requestId={requestId}
        onRetry={() => void loadPayments()}
      />
    );
  }

  const columns: DataTableColumn<ResidentPaymentRecordDto>[] = [
    {
      key: "ref",
      header: "Reference",
      renderCell: (row) => (
        <div>
          <p className="font-mono text-xs font-bold text-foreground">
            {row.paymentReference}
          </p>
          {row.bookingReference && (
            <p className="text-[11px] text-muted-foreground">
              Booking: {row.bookingReference}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "date",
      header: "Date",
      renderCell: (row) => (
        <span className="whitespace-nowrap text-sm text-foreground">
          {formatDateLabel(row.paymentDate)}
        </span>
      ),
    },
    {
      key: "category",
      header: "Category & Mode",
      renderCell: (row) => (
        <div>
          <p className="text-sm font-semibold text-foreground">{row.categoryLabel}</p>
          <p className="text-xs text-muted-foreground">
            {row.paymentModeLabel}
            {row.externalReference ? ` · Ref: ${row.externalReference}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      renderCell: (row) => (
        <span className="staynest-money font-bold text-foreground">
          {formatWholeMoney(row.amount, row.currency)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status & Receipt",
      renderCell: (row) => (
        <div className="space-y-1">
          <StatusBadge status={row.recordedStatus} />
          <p className="text-[11px] text-muted-foreground">{row.receiptStatusLabel}</p>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Payments &amp; Ledger · {data.residentReference}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Payments &amp; Balance
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Read-only resident statement reconciled from Finance records at {data.propertyName}.
          </p>
        </div>

        <Badge variant="neutral" className="gap-1.5 self-start sm:self-auto">
          <Lock className="h-3.5 w-3.5" />
          Read-Only Ledger
        </Badge>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Linked Total Payable
            </p>
            <p className="mt-2 staynest-money text-2xl font-extrabold text-foreground">
              {data.hasLinkedBooking ? formatWholeMoney(data.totalPayable) : "N/A"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {data.linkedBookingReference
                ? `Booking ${data.linkedBookingReference}`
                : "Manual stay record (no booking invoice)"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Total Recorded Payments
            </p>
            <p className="mt-2 staynest-money text-2xl font-extrabold text-emerald-700">
              {formatWholeMoney(data.totalPaid)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {data.payments.filter((p) => p.recordedStatus === "RECORDED").length} verified entry/entries
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Outstanding Balance
            </p>
            <p className="mt-2 staynest-money text-2xl font-extrabold text-foreground">
              {data.hasLinkedBooking ? formatWholeMoney(data.outstandingAmount) : "₹0"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {data.nextPaymentDueDate
                ? `Due from ${formatDateLabel(data.nextPaymentDueDate)}`
                : "No scheduled due date pending"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Payment Status
            </p>
            <div className="mt-2">
              {data.hasLinkedBooking ? (
                <StatusBadge status={data.paymentStatus} />
              ) : (
                <Badge variant="neutral">Managed by Property Desk</Badge>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Refunded or cancelled entries do not count as paid.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Honest Demo Billing Notice */}
      <div className="flex items-start gap-2.5 rounded-[14px] border border-primary/20 bg-primary/5 p-3.5 text-xs text-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <div className="space-y-1">
          <p className="font-semibold">Demo Billing Scope &amp; Receipt Note</p>
          <p className="text-muted-foreground">{data.demoLimitationNote}</p>
        </div>
      </div>

      {/* Payment History Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Wallet className="h-4 w-4 text-primary" />
            Payment History
          </CardTitle>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <ReceiptText className="h-3.5 w-3.5" />
            {data.payments.length} record(s)
          </span>
        </CardHeader>
        <CardContent>
          <DataTable
            data={data.payments}
            columns={columns}
            getRowKey={(row) => row.id}
            emptyTitle="No recorded payments found"
            emptyDescription="Payments recorded for your resident account or linked booking will appear here."
          />
        </CardContent>
      </Card>
    </div>
  );
}
