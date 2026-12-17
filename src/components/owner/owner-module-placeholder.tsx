"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  CheckCircle2,
  Info,
  SlidersHorizontal,
} from "lucide-react";
import { useOwnerContext } from "@/app/(owner)/admin/owner-context";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { PortalIcon } from "@/components/layout/portal-icon";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { OwnerModuleDefinition } from "@/lib/config/owner-modules";
import { cn } from "@/lib/utils/cn";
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

export function OwnerModulePlaceholder({
  definition,
}: {
  definition: OwnerModuleDefinition;
}) {
  const { selectedPropertyId, properties } = useOwnerContext();
  const searchParams = useSearchParams();
  const selectedCategoryCode = searchParams.get("category");
  const intentParam = searchParams.get("intent");

  const [dashboard, setDashboard] = React.useState<OwnerDashboardSummaryDto | null>(null);
  const [rooms, setRooms] = React.useState<OwnerPhysicalRoomDto[]>([]);
  const [categories, setCategories] = React.useState<DynamicMasterCategorySummaryDto[]>([]);
  const [loadedPropertyId, setLoadedPropertyId] = React.useState<string>("");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const isLoading = !errorMessage && (!selectedPropertyId || loadedPropertyId !== selectedPropertyId);

  const activeProperty =
    properties.find((p) => p.id === selectedPropertyId) ?? properties[0];

  React.useEffect(() => {
    if (!selectedPropertyId) return;
    let active = true;

    async function loadModuleContext() {
      const [dashRes, roomsRes, catRes] = await Promise.all([
        portalOverviewService.getOwnerDashboard(selectedPropertyId),
        definition.section === "rooms"
          ? roomCatalogService.listOwnerRooms({
              propertyId: selectedPropertyId,
              listingStatus: "PUBLISHED",
              pageSize: 20,
            })
          : Promise.resolve(null),
        definition.section === "masters"
          ? masterService.listMasterCategories()
          : Promise.resolve(null),
      ]);

      if (!active) return;

      if (!dashRes.success) {
        setErrorMessage(dashRes.error.message);
        setLoadedPropertyId(selectedPropertyId);
        return;
      }

      setErrorMessage(null);
      setDashboard(dashRes.data);
      if (roomsRes && roomsRes.success) setRooms(roomsRes.data.items);
      if (catRes && catRes.success) setCategories(catRes.data);
      setLoadedPropertyId(selectedPropertyId);
    }

    void loadModuleContext();
    return () => {
      active = false;
    };
  }, [definition.section, selectedPropertyId]);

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
      key: "beds",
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

  const renderContextSummary = () => {
    if (!dashboard) return null;

    switch (definition.section) {
      case "rooms":
        return (
          <div className="space-y-5">
            <Card>
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  <BedDouble className="h-4 w-4 text-primary" aria-hidden="true" />
                  Demo bed allocation snapshot · {dashboard.property.name}
                </CardTitle>
                <Badge variant="neutral">
                  {dashboard.occupancy.totalBeds} total beds (demo)
                </Badge>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-[14px] border border-border bg-muted/40 p-3.5">
                  <p className="text-xs text-muted-foreground">Occupied</p>
                  <p className="mt-1 staynest-money text-xl font-extrabold text-foreground">
                    {dashboard.occupancy.occupiedBeds}
                  </p>
                </div>
                <div className="rounded-[14px] border border-border bg-muted/40 p-3.5">
                  <p className="text-xs text-muted-foreground">Available</p>
                  <p className="mt-1 staynest-money text-xl font-extrabold text-success">
                    {dashboard.occupancy.availableBeds}
                  </p>
                </div>
                <div className="rounded-[14px] border border-border bg-muted/40 p-3.5">
                  <p className="text-xs text-muted-foreground">Held</p>
                  <p className="mt-1 staynest-money text-xl font-extrabold text-warning">
                    {dashboard.occupancy.heldBeds}
                  </p>
                </div>
                <div className="rounded-[14px] border border-border bg-muted/40 p-3.5">
                  <p className="text-xs text-muted-foreground">Blocked</p>
                  <p className="mt-1 staynest-money text-xl font-extrabold text-foreground">
                    {dashboard.occupancy.blockedBeds}
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="hidden md:block">
              <DataTable
                columns={roomColumns}
                data={rooms}
                getRowKey={(row) => row.id}
                emptyTitle="No rooms configured for this property"
              />
            </div>

            <div className="space-y-3 md:hidden">
              {rooms.map((row) => (
                <Card key={row.id}>
                  <CardContent className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-foreground">{row.roomNo}</p>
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
                      <span className="staynest-money font-bold text-foreground">
                        {formatMoney(row.monthlyRent)} / month
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        );

      case "masters":
        return (
          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
                Dynamic Master Categories ({categories.length})
              </CardTitle>
              <Badge variant="lilac">Read-only Demo Catalogue</Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedCategoryCode && (
                <div className="rounded-[14px] border border-primary/25 bg-secondary/50 p-3.5 text-sm text-foreground">
                  Selected category preview:{" "}
                  <strong className="font-bold">
                    {categories.find((c) => c.code === selectedCategoryCode)?.name ??
                      selectedCategoryCode}
                  </strong>
                  . Interactive create, edit, and archive controls will unlock in the
                  configuration workflow phase.
                </div>
              )}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                {categories.map((cat) => {
                  const isHighlighted = selectedCategoryCode === cat.code;
                  return (
                    <div
                      key={cat.id}
                      className={cn(
                        "flex flex-col justify-between rounded-[16px] border p-4 transition-colors",
                        isHighlighted
                          ? "border-primary bg-secondary/40"
                          : "border-border bg-card",
                      )}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-foreground">{cat.name}</h3>
                          <Badge variant="neutral" className="shrink-0 staynest-money">
                            {cat.configuredCount} items
                          </Badge>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                          {cat.description}
                        </p>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
                        {cat.sampleItems.slice(0, 3).map((item) => (
                          <span
                            key={item}
                            className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        );

      case "bookings":
        return (
          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <CardTitle className="text-base">
                Demo booking metrics · {dashboard.property.name}
              </CardTitle>
              <Badge variant="lilac">Illustrative Demo</Badge>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              {intentParam === "new" && (
                <div className="rounded-[14px] border border-primary/25 bg-secondary/50 p-3.5 text-foreground">
                  <p className="font-semibold">New booking workflow placeholder</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Creating live reservations, bed holds, and check-ins unlocks in upcoming
                    Owner ERP phases. No record has been created.
                  </p>
                </div>
              )}
              <p>
                Confirmed arrivals currently queued in demo data:{" "}
                <strong className="staynest-money font-bold text-foreground">
                  {dashboard.confirmedArrivalsCount}
                </strong>{" "}
                {dashboard.confirmedArrivalsCount === 1 ? "guest" : "guests"} awaiting move-in
                check-in.
              </p>
            </CardContent>
          </Card>
        );

      case "finance":
        return (
          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <CardTitle className="text-base">
                Demo financial summary · {dashboard.property.name}
              </CardTitle>
              <Badge variant="lilac">{dashboard.collectionPeriodLabel}</Badge>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[14px] border border-border bg-muted/40 p-4">
                <p className="text-xs text-muted-foreground">Collected (verified receipts)</p>
                <p className="mt-1 staynest-money text-2xl font-extrabold text-foreground">
                  {formatMoney(dashboard.collectedThisMonth)}
                </p>
              </div>
              <div className="rounded-[14px] border border-border bg-muted/40 p-4">
                <p className="text-xs text-muted-foreground">Outstanding (unpaid invoices)</p>
                <p className="mt-1 staynest-money text-2xl font-extrabold text-foreground">
                  {formatMoney(dashboard.outstandingBalance)}
                </p>
              </div>
            </CardContent>
          </Card>
        );

      case "services":
        return (
          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <CardTitle className="text-base">
                Service queue snapshot · {dashboard.property.name}
              </CardTitle>
              <Badge variant="warning">Demo Count</Badge>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Open and scheduled service requests in demo dataset:{" "}
              <strong className="staynest-money font-bold text-foreground">
                {dashboard.openServiceRequests}
              </strong>
              . Full ticket triage and staff dispatch unlocks in upcoming ERP phases.
            </CardContent>
          </Card>
        );

      case "inventory":
        return (
          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <CardTitle className="text-base">
                Stock threshold snapshot · {dashboard.property.name}
              </CardTitle>
              <Badge variant="danger">Demo Alert</Badge>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Consumables below reorder point in demo dataset:{" "}
              <strong className="staynest-money font-bold text-foreground">
                {dashboard.lowStockItems}
              </strong>
              . Inventory ledger and stock issue workflows unlock in upcoming ERP phases.
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Owner / {activeProperty?.name ?? "Property"} / {definition.title}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-secondary text-primary">
              <PortalIcon name={definition.icon} className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-foreground sm:text-3xl">
                {definition.title}
              </h1>
              <p className="mt-0.5 text-sm text-muted-foreground">{definition.subtitle}</p>
            </div>
          </div>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link href="/admin">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Business overview
          </Link>
        </Button>
      </div>

      {/* Scope Disclosure */}
      <Card className="border-primary/20 bg-secondary/35">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-foreground">
                Foundation Shell Placeholder · {definition.plannedPhaseLabel}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Selected property context ({activeProperty?.name ?? "Default"} ·{" "}
                {activeProperty?.code ?? "DEMO"}) is preserved across navigation. Operational
                transactions for this module will be implemented in subsequent ERP phases.
              </p>
            </div>
          </div>
          <Badge variant="lilac" className="self-start shrink-0 sm:self-center">
            Demo Preview
          </Badge>
        </CardContent>
      </Card>

      {errorMessage ? (
        <ErrorState message={errorMessage} />
      ) : isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <>
          {renderContextSummary()}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Planned module scope</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <ul className="space-y-2.5">
                {definition.capabilities.map((cap) => (
                  <li
                    key={cap}
                    className="flex items-start gap-2.5 text-sm text-foreground/90"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
                <Button variant="primary" size="sm" asChild>
                  <Link href="/admin">
                    Return to overview
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                {definition.section !== "masters" && (
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/admin/masters">Inspect Dynamic Masters</Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
