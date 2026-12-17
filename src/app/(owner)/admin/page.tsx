"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  ChevronRight,
  Clock,
  Info,
  Package,
  Plus,
  SlidersHorizontal,
  Wallet,
  Wrench,
} from "lucide-react";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { MetricCard } from "@/components/shared/metric-card";
import { RevenueChartCard } from "@/components/shared/revenue-chart-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatMoney } from "@/lib/utils/format";
import {
  masterService,
  portalOverviewService,
  roomCatalogService,
} from "@/mock/services/portal-services";
import type {
  DynamicMasterCategorySummaryDto,
  OwnerDashboardSummaryDto,
  OwnerPhysicalRoomDto,
} from "@/types/entities";
import { useOwnerContext } from "./owner-context";

export default function OwnerAdminPage() {
  const { selectedPropertyId } = useOwnerContext();

  const [dashboard, setDashboard] = React.useState<OwnerDashboardSummaryDto | null>(null);
  const [rooms, setRooms] = React.useState<OwnerPhysicalRoomDto[]>([]);
  const [masterCategories, setMasterCategories] = React.useState<
    DynamicMasterCategorySummaryDto[]
  >([]);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [simulateError, setSimulateError] = React.useState<boolean>(false);

  const [refreshTick, setRefreshTick] = React.useState(0);

  const retryLoad = React.useCallback(() => {
    setSimulateError(false);
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshTick((t) => t + 1);
  }, []);

  React.useEffect(() => {
    let active = true;

    async function fetchDashboard() {
      if (!selectedPropertyId) return;
      if (simulateError) {
        await Promise.resolve();
        if (!active) return;
        setErrorMessage(
          "Simulated 409 Conflict / API error state to verify ErrorState recovery.",
        );
        setRequestId("MOCK-ERR-409");
        setIsLoading(false);
        return;
      }

      const [dashRes, roomRes, masterRes] = await Promise.all([
        portalOverviewService.getOwnerDashboard(selectedPropertyId),
        roomCatalogService.listOwnerRooms({
          propertyId: selectedPropertyId,
          listingStatus: "PUBLISHED",
          pageSize: 20,
        }),
        masterService.listMasterCategories(),
      ]);

      if (!active) return;

      if (!dashRes.success) {
        setErrorMessage(dashRes.error.message);
        setRequestId(dashRes.requestId);
        setIsLoading(false);
        return;
      }

      setErrorMessage(null);
      setDashboard(dashRes.data);
      setRequestId(dashRes.requestId);
      if (roomRes.success) setRooms(roomRes.data.items);
      if (masterRes.success) setMasterCategories(masterRes.data);
      setIsLoading(false);
    }

    void fetchDashboard();
    return () => {
      active = false;
    };
  }, [selectedPropertyId, simulateError, refreshTick]);

  const roomColumns: DataTableColumn<OwnerPhysicalRoomDto>[] = [
    {
      key: "roomNo",
      header: "Room",
      renderCell: (row) => (
        <div>
          <span className="font-semibold text-foreground">{row.roomNo}</span>
          <span className="block text-xs text-muted-foreground">{row.floorLabel}</span>
        </div>
      ),
    },
    {
      key: "category",
      header: "Configuration",
      renderCell: (row) => (
        <span>
          {row.sharingLabel} · {row.coolingLabel}
        </span>
      ),
    },
    {
      key: "availability",
      header: "Beds",
      renderCell: (row) => (
        <span className="staynest-money font-medium">
          {row.bedSummary.availableBeds} / {row.bedSummary.totalBeds} free
        </span>
      ),
    },
    {
      key: "rent",
      header: "Monthly Rent",
      renderCell: (row) => (
        <span className="staynest-money font-semibold">{formatMoney(row.monthlyRent)}</span>
      ),
    },
    {
      key: "status",
      header: "Listing",
      renderCell: (row) => <StatusBadge status={row.listingStatus} />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Owner / {dashboard?.property.name ?? "Property"}
            </p>
            <Badge variant="neutral" className="text-[10px]">
              Illustrative demo data
            </Badge>
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold text-foreground sm:text-3xl">
            Business overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Foundation workspace shell for multi-property PG operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSimulateError((prev) => !prev)}
              >
                {simulateError ? "Clear error preview" : "Preview error state"}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              Test ErrorState recovery pattern without leaving the Owner shell
            </TooltipContent>
          </Tooltip>

          <Button asChild>
            <Link href="/admin/bookings?intent=new">
              <Plus className="h-4 w-4" aria-hidden="true" />
              New booking
            </Link>
          </Button>
        </div>
      </div>

      {errorMessage ? (
        <ErrorState
          statusCode={409}
          message={errorMessage}
          requestId={requestId}
          onRetry={retryLoad}
        />
      ) : isLoading || !dashboard ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <>
          {/* Occupancy Hero + Financial Metrics */}
          <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
            <section className="staynest-hero flex flex-col justify-between p-6 sm:p-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.13em] text-brand-lime">
                    LIVE OCCUPANCY (DEMO) · {dashboard.property.code}
                  </p>
                  <h2 className="mt-2 staynest-money text-4xl font-extrabold text-white sm:text-5xl">
                    {dashboard.occupancy.occupancyPercent}%
                  </h2>
                  <p className="mt-2 text-sm text-white/85">
                    {dashboard.occupancy.occupiedBeds} occupied ·{" "}
                    {dashboard.occupancy.availableBeds} available ·{" "}
                    {dashboard.occupancy.heldBeds} held ·{" "}
                    {dashboard.occupancy.blockedBeds} blocked
                  </p>
                </div>

                {/* Accessible Occupancy Ring */}
                <div
                  aria-label={`Occupancy ${dashboard.occupancy.occupancyPercent} percent`}
                  className="grid h-24 w-24 shrink-0 place-items-center rounded-full sm:h-28 sm:w-28"
                  style={{
                    background: `conic-gradient(#D6F36B ${dashboard.occupancy.occupancyPercent}%, rgba(255,255,255,0.18) 0)`,
                  }}
                >
                  <div className="grid h-[76px] w-[76px] place-content-center rounded-full bg-brand-dark text-center sm:h-[90px] sm:w-[90px]">
                    <strong className="staynest-money text-sm font-extrabold text-white">
                      {dashboard.occupancy.occupiedBeds}/{dashboard.occupancy.totalBeds}
                    </strong>
                    <span className="text-[11px] text-white/75">beds</span>
                  </div>
                </div>
              </div>

              {/* Progress Indicator */}
              <div className="mt-5 space-y-2">
                <div
                  role="progressbar"
                  aria-valuenow={dashboard.occupancy.occupancyPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Property bed occupancy rate"
                  className="h-2 w-full overflow-hidden rounded-full bg-white/15"
                >
                  <div
                    className="h-full rounded-full bg-brand-lime transition-all"
                    style={{ width: `${dashboard.occupancy.occupancyPercent}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/75">
                  <span>Total beds: {dashboard.occupancy.totalBeds} (demo)</span>
                  <span>
                    {dashboard.occupancy.occupiedBeds} occupied ·{" "}
                    {dashboard.occupancy.availableBeds} available
                  </span>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button variant="lime" size="sm" asChild>
                  <Link href="/admin/rooms">
                    Inspect room inventory
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Link
                  href="#inventory-preview"
                  className="text-xs font-medium text-white/80 underline-offset-4 hover:text-white hover:underline staynest-focus rounded-sm px-1 py-1"
                >
                  Jump to rooms table
                </Link>
              </div>
            </section>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <MetricCard
                label="Collected"
                period={dashboard.collectionPeriodLabel}
                value={formatMoney(dashboard.collectedThisMonth)}
                detail="Verified receipts"
                icon={<Wallet className="h-5 w-5" aria-hidden="true" />}
                tone="success"
                href="/admin/finance"
              />
              <MetricCard
                label="Outstanding"
                value={formatMoney(dashboard.outstandingBalance)}
                detail="Unpaid rent invoices"
                icon={<Clock className="h-5 w-5" aria-hidden="true" />}
                tone="warning"
                href="/admin/finance"
              />
              <MetricCard
                label="Service requests"
                value={String(dashboard.openServiceRequests)}
                detail="Open & scheduled"
                icon={<Wrench className="h-5 w-5" aria-hidden="true" />}
                tone="lilac"
                href="/admin/services"
              />
              <MetricCard
                label="Low stock alerts"
                value={String(dashboard.lowStockItems)}
                detail="Below reorder point"
                icon={<Package className="h-5 w-5" aria-hidden="true" />}
                tone="lime"
                href="/admin/inventory"
              />
            </div>
          </div>

          {/* Attention Queue + Revenue Chart */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
                <div>
                  <CardTitle>Needs attention</CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Illustrative demo action items synced with KPI cards
                  </p>
                </div>
                <Badge variant="neutral">Request {requestId}</Badge>
              </CardHeader>
              <CardContent className="divide-y divide-border">
                {dashboard.attentionItems.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="group flex items-center justify-between gap-3 rounded-[10px] px-2 py-3.5 transition-colors first:pt-2 last:pb-2 hover:bg-muted/50 staynest-focus"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground group-hover:text-primary">
                        {item.title}
                      </p>
                      <p className="text-xs text-muted-foreground">{item.detail}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <StatusBadge
                        status={
                          item.severity === "danger"
                            ? "OVERDUE"
                            : item.severity === "warning"
                              ? "OPEN"
                              : "SCHEDULED"
                        }
                      />
                      <ChevronRight
                        className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>

            <RevenueChartCard data={dashboard.revenueTrend} />
          </div>

          {/* Property Rooms & Dynamic Masters Tabs */}
          <section id="inventory-preview">
            <Tabs defaultValue="rooms">
              <TabsList className="grid h-auto w-full grid-cols-2 sm:inline-flex sm:w-auto">
                <TabsTrigger
                  value="rooms"
                  className="min-h-[42px] px-2 text-[11px] sm:px-4 sm:text-sm"
                >
                  <BedDouble
                    className="mr-1.5 hidden h-4 w-4 shrink-0 sm:inline-block"
                    aria-hidden="true"
                  />
                  <span>Property Rooms ({rooms.length})</span>
                </TabsTrigger>
                <TabsTrigger
                  value="masters"
                  className="min-h-[42px] px-2 text-[11px] sm:px-4 sm:text-sm"
                >
                  <SlidersHorizontal
                    className="mr-1.5 hidden h-4 w-4 shrink-0 sm:inline-block"
                    aria-hidden="true"
                  />
                  <span>Dynamic Masters ({masterCategories.length})</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="rooms" className="space-y-4">
                <div className="hidden md:block">
                  <DataTable
                    columns={roomColumns}
                    data={rooms}
                    getRowKey={(row) => row.id}
                    emptyTitle="No rooms configured for this property"
                  />
                </div>

                <div className="space-y-3 md:hidden">
                  {rooms.length === 0 ? (
                    <Card>
                      <CardContent className="p-5 text-center text-sm text-muted-foreground">
                        No rooms configured for this property
                      </CardContent>
                    </Card>
                  ) : (
                    rooms.map((row) => (
                      <Card key={row.id}>
                        <CardContent className="space-y-3 p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-base font-bold text-foreground">
                                {row.roomNo}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {row.floorLabel} · {row.sharingLabel} · {row.coolingLabel}
                              </p>
                            </div>
                            <StatusBadge status={row.listingStatus} />
                          </div>
                          <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs">
                            <span className="staynest-money font-medium text-muted-foreground">
                              {row.bedSummary.availableBeds} / {row.bedSummary.totalBeds} free
                            </span>
                            <span className="staynest-money text-sm font-bold text-foreground">
                              {formatMoney(row.monthlyRent)} / mo
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    Showing sample demo room records for {dashboard.property.name}.
                  </span>
                  <Link
                    href="/admin/rooms"
                    className="inline-flex items-center gap-1 font-semibold text-primary hover:underline staynest-focus rounded-sm"
                  >
                    Open Rooms &amp; bed inventory
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </TabsContent>

              <TabsContent value="masters" className="space-y-4">
                <Card>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                    <div className="flex items-start gap-2.5">
                      <Info
                        className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        Configurable ERP taxonomies loaded from the master service
                        (illustrative demo item counts). Select any category to inspect its
                        configuration preview.
                      </p>
                    </div>
                    <Badge variant="lilac" className="shrink-0">
                      18 categories · Demo
                    </Badge>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {masterCategories.map((category) => (
                    <Card
                      key={category.id}
                      className="flex flex-col justify-between transition-colors hover:border-primary/40"
                    >
                      <CardContent className="flex flex-1 flex-col justify-between gap-4 p-5">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-bold text-foreground">
                              {category.name}
                            </h3>
                            <Badge variant="neutral" className="shrink-0 staynest-money">
                              {category.configuredCount} demo items
                            </Badge>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                            {category.description}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {category.sampleItems.slice(0, 3).map((item) => (
                              <span
                                key={item}
                                className="rounded-full bg-secondary/60 px-2.5 py-0.5 text-[11px] font-medium text-primary"
                              >
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-border/70 pt-3">
                          <span className="text-[11px] text-muted-foreground">
                            Read-only foundation
                          </span>
                          <Link
                            href={`/admin/masters?category=${category.code}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline staynest-focus rounded-sm"
                          >
                            Configure
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </section>
        </>
      )}
    </div>
  );
}
