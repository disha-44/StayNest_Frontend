"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Edit3,
  Eye,
  History,
  Inbox,
  Info,
  Package,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { useOwnerContext } from "@/app/(owner)/admin/owner-context";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { useToast } from "@/components/feedback/toast";
import { InventoryDetailsDrawer } from "@/components/owner/inventory-details-drawer";
import { InventoryItemDialog } from "@/components/owner/inventory-item-dialog";
import {
  InventoryMovementDialog,
  type StockMovementDialogMode,
} from "@/components/owner/inventory-movement-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
import { Pagination } from "@/components/tables/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  inventoryService,
  type InventoryItemStatus,
  type InventoryStockStatus,
  type InventoryTransactionType,
  type OwnerInventoryItemDto,
  type OwnerInventoryListResultDto,
  type OwnerInventorySortOption,
  type OwnerInventoryTransactionDto,
} from "@/modules/inventory";
import type { PaginationMeta } from "@/types/common";

const DEFAULT_PAGE_SIZE = 4;

export function InventoryWorkspace() {
  const { selectedPropertyId, properties } = useOwnerContext();
  const { notify } = useToast();

  const [activeTab, setActiveTab] = React.useState<"items" | "history">("items");
  const [searchText, setSearchText] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("ALL");
  const [stockStatusFilter, setStockStatusFilter] = React.useState<
    InventoryStockStatus | "ALL"
  >("ALL");
  const [itemStatusFilter, setItemStatusFilter] = React.useState<
    InventoryItemStatus | "ALL"
  >("ALL");
  const [sortOption, setSortOption] =
    React.useState<OwnerInventorySortOption>("name_asc");
  const [page, setPage] = React.useState(1);

  // Movement history filters
  const [txItemFilter, setTxItemFilter] = React.useState("ALL");
  const [txTypeFilter, setTxTypeFilter] = React.useState<
    InventoryTransactionType | "ALL"
  >("ALL");
  const [txDateFrom, setTxDateFrom] = React.useState("");
  const [txDateTo, setTxDateTo] = React.useState("");

  // Data state
  const [invData, setInvData] = React.useState<OwnerInventoryListResultDto | null>(
    null,
  );
  const [pagination, setPagination] = React.useState<PaginationMeta | undefined>(
    undefined,
  );
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [refreshToken, setRefreshToken] = React.useState(0);
  const [loadedQueryKey, setLoadedQueryKey] = React.useState("");

  // Modals & Drawer
  const [itemDialogOpen, setItemDialogOpen] = React.useState(false);
  const [editingItem, setEditingItem] =
    React.useState<OwnerInventoryItemDto | null>(null);
  const [movementOpen, setMovementOpen] = React.useState(false);
  const [movementMode, setMovementMode] =
    React.useState<StockMovementDialogMode>("STOCK_IN");
  const [movementItemId, setMovementItemId] = React.useState<string | null>(null);
  const [selectedItem, setSelectedItem] =
    React.useState<OwnerInventoryItemDto | null>(null);
  const [selectedItemTxs, setSelectedItemTxs] = React.useState<
    OwnerInventoryTransactionDto[]
  >([]);
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const activeProperty =
    properties.find((p) => p.id === selectedPropertyId) ?? properties[0];
  const propertyId = activeProperty?.id ?? "";

  const currentQueryKey = `${propertyId}|${searchText}|${categoryFilter}|${stockStatusFilter}|${itemStatusFilter}|${sortOption}|${page}|${txItemFilter}|${txTypeFilter}|${txDateFrom}|${txDateTo}|${refreshToken}`;
  const isLoading = loadedQueryKey !== currentQueryKey;

  React.useEffect(() => {
    if (!propertyId) return;
    let active = true;

    inventoryService
      .listOwnerInventory({
        propertyId,
        search: searchText || undefined,
        categoryCode: categoryFilter === "ALL" ? undefined : categoryFilter,
        stockStatus: stockStatusFilter,
        itemStatus: itemStatusFilter,
        sort: sortOption,
        page,
        pageSize: DEFAULT_PAGE_SIZE,
        txItemId: txItemFilter === "ALL" ? undefined : txItemFilter,
        txType: txTypeFilter,
        txDateFrom: txDateFrom || undefined,
        txDateTo: txDateTo || undefined,
      })
      .then((res) => {
        if (!active) return;
        setRequestId(res.requestId);
        if (!res.success) {
          setErrorMessage(
            res.error?.message ?? "Unable to load inventory for this property.",
          );
          setLoadedQueryKey(currentQueryKey);
          return;
        }
        if (!res.data) {
          setErrorMessage("Unable to load inventory for this property.");
          setLoadedQueryKey(currentQueryKey);
          return;
        }

        setErrorMessage(null);
        setInvData(res.data);
        setPagination(res.meta?.pagination as PaginationMeta | undefined);
        setLoadedQueryKey(currentQueryKey);

        setSelectedItem((prev) => {
          if (!prev) return null;
          return (
            res.data!.allPropertyItems.find((i) => i.id === prev.id) ?? null
          );
        });
      });

    return () => {
      active = false;
    };
  }, [
    propertyId,
    searchText,
    categoryFilter,
    stockStatusFilter,
    itemStatusFilter,
    sortOption,
    page,
    txItemFilter,
    txTypeFilter,
    txDateFrom,
    txDateTo,
    refreshToken,
    currentQueryKey,
  ]);

  const handleResetFilters = () => {
    setSearchText("");
    setCategoryFilter("ALL");
    setStockStatusFilter("ALL");
    setItemStatusFilter("ALL");
    setSortOption("name_asc");
    setPage(1);
  };

  const handleResetTxFilters = () => {
    setTxItemFilter("ALL");
    setTxTypeFilter("ALL");
    setTxDateFrom("");
    setTxDateTo("");
  };

  const hasActiveItemFilters =
    searchText.trim() !== "" ||
    categoryFilter !== "ALL" ||
    stockStatusFilter !== "ALL" ||
    itemStatusFilter !== "ALL";

  const hasActiveTxFilters =
    txItemFilter !== "ALL" ||
    txTypeFilter !== "ALL" ||
    txDateFrom !== "" ||
    txDateTo !== "";

  const handleOpenAdd = () => {
    setEditingItem(null);
    setItemDialogOpen(true);
  };

  const handleOpenEdit = (item: OwnerInventoryItemDto) => {
    setEditingItem(item);
    setItemDialogOpen(true);
  };

  const handleStartMovement = (
    item: OwnerInventoryItemDto | null,
    mode: StockMovementDialogMode,
  ) => {
    setMovementItemId(item?.id ?? null);
    setMovementMode(mode);
    setMovementOpen(true);
  };

  const handleOpenDrawer = async (item: OwnerInventoryItemDto) => {
    setSelectedItem(item);
    setDrawerOpen(true);
    const fresh = await inventoryService.getOwnerInventoryItemById(
      propertyId,
      item.id,
    );
    if (fresh.success && fresh.data) {
      setSelectedItem(fresh.data.item);
      setSelectedItemTxs(fresh.data.transactions);
    }
  };

  const handleSavedItem = (
    saved: OwnerInventoryItemDto,
    mode: "create" | "edit",
  ) => {
    setItemDialogOpen(false);
    setEditingItem(null);
    setPage(1);
    setRefreshToken((n) => n + 1);
    if (selectedItem?.id === saved.id) {
      void handleOpenDrawer(saved);
    }
    notify({
      variant: "success",
      title: mode === "edit" ? `Updated ${saved.sku}` : `Created ${saved.sku}`,
      description:
        mode === "edit"
          ? `${saved.name} updated cleanly without altering stock balance.`
          : `${saved.name} initialized with opening stock ${saved.currentStock} ${saved.unitShortLabel}.`,
    });
  };

  const handleMovementCompleted = ({
    item,
    transaction,
    mode,
  }: {
    item: OwnerInventoryItemDto;
    transaction: OwnerInventoryTransactionDto;
    mode: StockMovementDialogMode;
  }) => {
    setMovementOpen(false);
    setRefreshToken((n) => n + 1);
    if (drawerOpen && selectedItem?.id === item.id) {
      void handleOpenDrawer(item);
    }
    notify({
      variant: "success",
      title: `${transaction.transactionRef} · ${
        mode === "STOCK_IN"
          ? "Stock In recorded"
          : mode === "STOCK_OUT"
            ? "Stock Out issued"
            : "Stock adjusted"
      }`,
      description: `${item.name}: ${transaction.previousBalance} → ${transaction.resultingBalance} ${item.unitShortLabel}.`,
    });
  };

  const summary = invData?.summary;
  const items = invData?.items ?? [];
  const lowStockAlerts = invData?.lowStockAlerts ?? [];
  const allPropertyItems = invData?.allPropertyItems ?? [];
  const transactions = invData?.transactions ?? [];
  const categoryOptions = invData?.categoryOptions ?? [];
  const activeItemsForMovement = allPropertyItems.filter(
    (i) => i.itemStatus === "ACTIVE",
  );

  const itemColumns: DataTableColumn<OwnerInventoryItemDto>[] = [
    {
      key: "item",
      header: "Item & SKU",
      renderCell: (row) => (
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-xs font-bold text-primary">
              {row.sku}
            </span>
            {row.itemStatus === "INACTIVE" && <StatusBadge status="INACTIVE" />}
          </div>
          <p className="font-semibold text-foreground">{row.name}</p>
          <p className="text-xs text-muted-foreground">{row.categoryLabel}</p>
        </div>
      ),
    },
    {
      key: "stock",
      header: "Current Stock",
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="text-sm font-extrabold text-foreground">
            {row.currentStock} {row.unitShortLabel}
          </p>
          <p className="text-muted-foreground">
            Reorder at {row.reorderLevel} {row.unitShortLabel}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Stock Status",
      renderCell: (row) => <StatusBadge status={row.stockStatus} />,
    },
    {
      key: "updated",
      header: "Last Updated",
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-medium text-foreground">
            {formatDateLabel(row.updatedAtIso)}
          </p>
          {row.unitCost !== undefined && (
            <p className="staynest-money text-muted-foreground">
              {formatMoney(row.unitCost)} / {row.unitShortLabel}
            </p>
          )}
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
            onClick={() => handleOpenEdit(row)}
          >
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void handleOpenDrawer(row)}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            View
          </Button>
        </div>
      ),
    },
  ];

  const txColumns: DataTableColumn<OwnerInventoryTransactionDto>[] = [
    {
      key: "ref",
      header: "Movement Ref",
      renderCell: (row) => (
        <div className="space-y-1">
          <span className="font-mono text-xs font-bold text-primary">
            {row.transactionRef}
          </span>
          <div>
            <StatusBadge status={row.transactionType} />
          </div>
        </div>
      ),
    },
    {
      key: "item",
      header: "Item",
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-foreground">{row.itemName}</p>
          <p className="font-mono text-[11px] text-muted-foreground">
            {row.itemSku}
          </p>
        </div>
      ),
    },
    {
      key: "qty",
      header: "Change & Balance",
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p
            className={`font-extrabold ${
              row.quantityDelta > 0
                ? "text-emerald-700"
                : row.quantityDelta < 0
                  ? "text-amber-700"
                  : "text-foreground"
            }`}
          >
            {row.quantityDelta > 0 ? `+${row.quantityDelta}` : row.quantityDelta}{" "}
            {row.unitShortLabel}
          </p>
          <p className="text-muted-foreground">
            {row.previousBalance} → {row.resultingBalance} {row.unitShortLabel}
          </p>
        </div>
      ),
    },
    {
      key: "reason",
      header: "Purpose / Reference",
      renderCell: (row) => (
        <div className="max-w-xs space-y-0.5 text-xs">
          <p className="font-medium text-foreground">
            {row.purposeLabel ?? row.reason ?? row.referenceNo ?? "Ledger entry"}
          </p>
          {(row.referenceNo || row.notes) && (
            <p className="truncate text-muted-foreground">
              {[row.referenceNo ? `Ref: ${row.referenceNo}` : null, row.notes]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "date",
      header: "Date",
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-foreground">
            {formatDateLabel(row.transactionDate)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Logged {formatDateLabel(row.createdAtIso)}
          </p>
        </div>
      ),
    },
  ];

  return (
    <div className="min-w-0 space-y-6">
      {/* Workspace Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            OWNER / {activeProperty?.name ?? "PROPERTY"}
          </p>
          <h1 className="font-heading mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Inventory & Stock
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track property storeroom items, monitor low-stock thresholds, and
            maintain an append-only ledger of stock inflows, issues, and audits.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleStartMovement(null, "STOCK_IN")}
          >
            <ArrowDownLeft className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            Stock In
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleStartMovement(null, "STOCK_OUT")}
          >
            <ArrowUpRight className="h-4 w-4 text-amber-600" aria-hidden="true" />
            Stock Out
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleStartMovement(null, "ADJUSTMENT")}
          >
            <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
            Adjust
          </Button>
          <Button type="button" onClick={handleOpenAdd}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add item
          </Button>
        </div>
      </div>

      {/* Property Scope Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-border bg-card px-4 py-3 text-xs">
        <div className="flex items-center gap-2 text-foreground">
          <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>
            Scoped to <strong>{activeProperty?.name}</strong> (
            {activeProperty?.locality}, {activeProperty?.city})
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
          <Info className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>
            Balances reconciled with append-only movement ledger · Mock session state
          </span>
        </div>
      </div>

      {/* Summary KPI Cards */}
      {summary ? (
        <section
          aria-label="Inventory summary metrics"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Total Inventory Items
              </p>
              <p className="font-heading mt-1 text-2xl font-extrabold text-foreground">
                {summary.totalItems}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {summary.activeItemsCount} active in property
              </p>
            </CardContent>
          </Card>

          {summary.totalStockValue !== null && (
            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-muted-foreground">
                  Total Stock Value
                </p>
                <p className="font-heading staynest-money mt-1 text-2xl font-extrabold text-primary">
                  {formatMoney(summary.totalStockValue)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Across {summary.costedItemsCount} costed active items
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Low Stock Items
              </p>
              <p className="font-heading mt-1 text-2xl font-extrabold text-amber-700">
                {summary.lowStockCount}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                At or below reorder level
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Out of Stock Items
              </p>
              <p className="font-heading mt-1 text-2xl font-extrabold text-destructive">
                {summary.outOfStockCount}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Zero available balance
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

      {/* Low Stock & Out of Stock Alerts Section */}
      {lowStockAlerts.length > 0 && (
        <section
          aria-label="Restock alerts"
          className="rounded-[20px] border border-amber-300/80 bg-amber-50/75 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle
                className="h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-heading text-sm font-bold text-amber-950">
                  Restock attention needed ({lowStockAlerts.length})
                </h2>
                <p className="text-[11px] text-amber-900">
                  Demo threshold alerts only — no automatic purchase orders or
                  notifications are triggered.
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setActiveTab("items");
                setStockStatusFilter("LOW_STOCK");
                setPage(1);
              }}
            >
              Filter low stock
            </Button>
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {lowStockAlerts.map((alertItem) => (
              <div
                key={alertItem.id}
                className="flex items-center justify-between gap-2 rounded-[14px] border border-amber-200 bg-card p-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate font-bold text-foreground">
                    {alertItem.name}
                  </p>
                  <p className="text-muted-foreground">
                    {alertItem.currentStock} {alertItem.unitShortLabel} left · Reorder{" "}
                    {alertItem.reorderLevel} {alertItem.unitShortLabel}
                  </p>
                  <StatusBadge status={alertItem.stockStatus} />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => handleStartMovement(alertItem, "STOCK_IN")}
                >
                  Restock
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Tabs: Inventory Directory vs Movement History */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "items" | "history")}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="items">
              <Package className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Inventory directory ({pagination?.totalItems ?? summary?.totalItems ?? 0})
            </TabsTrigger>
            <TabsTrigger value="history">
              <History className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Movement history ({transactions.length})
            </TabsTrigger>
          </TabsList>

          <Badge variant="neutral">Append-only ledger active</Badge>
        </div>

        {/* TAB 1: INVENTORY DIRECTORY */}
        <TabsContent value="items" className="mt-4 space-y-4">
          <Card>
            <CardContent className="grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={searchText}
                  onChange={(e) => {
                    setSearchText(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search item name or SKU..."
                  aria-label="Search inventory items"
                  className="pl-9"
                />
              </div>

              <Select
                value={categoryFilter}
                onValueChange={(v) => {
                  setCategoryFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by category">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All categories</SelectItem>
                  {categoryOptions.map((cat) => (
                    <SelectItem key={cat.code} value={cat.code}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={stockStatusFilter}
                onValueChange={(v) => {
                  setStockStatusFilter(v as InventoryStockStatus | "ALL");
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by stock status">
                  <SelectValue placeholder="All stock levels" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All stock levels</SelectItem>
                  <SelectItem value="IN_STOCK">In stock</SelectItem>
                  <SelectItem value="LOW_STOCK">Low stock</SelectItem>
                  <SelectItem value="OUT_OF_STOCK">Out of stock</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={itemStatusFilter}
                onValueChange={(v) => {
                  setItemStatusFilter(v as InventoryItemStatus | "ALL");
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by item status">
                  <SelectValue placeholder="Active / Inactive" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All item statuses</SelectItem>
                  <SelectItem value="ACTIVE">Active items</SelectItem>
                  <SelectItem value="INACTIVE">Inactive items</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={sortOption}
                onValueChange={(v) => {
                  setSortOption(v as OwnerInventorySortOption);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Sort inventory items">
                  <SelectValue placeholder="Sort items" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name_asc">Name: A–Z</SelectItem>
                  <SelectItem value="name_desc">Name: Z–A</SelectItem>
                  <SelectItem value="stock_asc">Stock: Low to High</SelectItem>
                  <SelectItem value="stock_desc">Stock: High to Low</SelectItem>
                  <SelectItem value="updated_desc">Recently updated</SelectItem>
                </SelectContent>
              </Select>

              <Button
                type="button"
                variant="outline"
                aria-label="Reset item filters"
                disabled={!hasActiveItemFilters && sortOption === "name_asc"}
                onClick={handleResetFilters}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset filters
              </Button>
            </CardContent>
          </Card>

          {errorMessage ? (
            <ErrorState
              title="Unable to load inventory"
              message={errorMessage}
              requestId={requestId}
              onRetry={() => setRefreshToken((n) => n + 1)}
            />
          ) : isLoading ? (
            <div className="grid gap-3 md:grid-cols-2">
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : items.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Inbox className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="font-heading mt-3 text-lg font-bold text-foreground">
                  No inventory items match these filters
                </h2>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                  Adjust your search, category, stock level, or item status filter,
                  or add a new supply item for {activeProperty?.name}.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                  {hasActiveItemFilters && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleResetFilters}
                    >
                      Reset filters
                    </Button>
                  )}
                  <Button type="button" onClick={handleOpenAdd}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add item
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="hidden lg:block">
                <DataTable
                  columns={itemColumns}
                  data={items}
                  getRowKey={(row) => row.id}
                />
              </div>

              <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                {items.map((row) => (
                  <Card key={row.id}>
                    <CardContent className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-bold text-primary">
                            {row.sku}
                          </span>
                          <h3 className="font-heading mt-0.5 text-base font-bold text-foreground">
                            {row.name}
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            {row.categoryLabel}
                          </p>
                        </div>
                        <StatusBadge status={row.stockStatus} />
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-[12px] bg-muted/40 p-2.5 text-xs">
                        <div>
                          <p className="text-muted-foreground">Current stock</p>
                          <p className="font-bold text-foreground">
                            {row.currentStock} {row.unitShortLabel}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Reorder level</p>
                          <p className="font-semibold text-foreground">
                            {row.reorderLevel} {row.unitShortLabel}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handleOpenEdit(row)}
                        >
                          <Edit3 className="h-4 w-4" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => void handleOpenDrawer(row)}
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          View
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {pagination && pagination.totalPages > 1 && (
                <Pagination
                  meta={pagination}
                  onPageChange={(nextPage) => setPage(nextPage)}
                />
              )}
            </>
          )}
        </TabsContent>

        {/* TAB 2: APPEND-ONLY STOCK MOVEMENT HISTORY */}
        <TabsContent value="history" className="mt-4 space-y-4">
          <Card>
            <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
              <Select value={txItemFilter} onValueChange={setTxItemFilter}>
                <SelectTrigger aria-label="Filter movement history by item">
                  <SelectValue placeholder="All items" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All inventory items</SelectItem>
                  {allPropertyItems.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name} ({item.sku})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={txTypeFilter}
                onValueChange={(v) =>
                  setTxTypeFilter(v as InventoryTransactionType | "ALL")
                }
              >
                <SelectTrigger aria-label="Filter by movement type">
                  <SelectValue placeholder="All movement types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All transaction types</SelectItem>
                  <SelectItem value="OPENING">Opening balance</SelectItem>
                  <SelectItem value="STOCK_IN">Stock in</SelectItem>
                  <SelectItem value="STOCK_OUT">Stock out</SelectItem>
                  <SelectItem value="ADJUSTMENT">Adjustment</SelectItem>
                </SelectContent>
              </Select>

              <div>
                <Input
                  type="date"
                  aria-label="Movement date from"
                  value={txDateFrom}
                  onChange={(e) => setTxDateFrom(e.target.value)}
                />
              </div>

              <div>
                <Input
                  type="date"
                  aria-label="Movement date to"
                  value={txDateTo}
                  onChange={(e) => setTxDateTo(e.target.value)}
                />
              </div>

              <Button
                type="button"
                variant="outline"
                disabled={!hasActiveTxFilters}
                onClick={handleResetTxFilters}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset ledger filters
              </Button>
            </CardContent>
          </Card>

          {transactions.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <History
                  className="h-8 w-8 text-muted-foreground"
                  aria-hidden="true"
                />
                <h2 className="font-heading mt-3 text-lg font-bold text-foreground">
                  No stock movements match these filters
                </h2>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                  Stock transactions are append-only and never overwritten. Clear
                  your filters or record a Stock In, Stock Out, or Adjustment.
                </p>
                {hasActiveTxFilters && (
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-4"
                    onClick={handleResetTxFilters}
                  >
                    Reset ledger filters
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="hidden lg:block">
                <DataTable
                  columns={txColumns}
                  data={transactions}
                  getRowKey={(row) => row.id}
                />
              </div>

              <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                {transactions.map((tx) => (
                  <Card key={tx.id}>
                    <CardContent className="space-y-2 p-4 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-primary">
                          {tx.transactionRef}
                        </span>
                        <StatusBadge status={tx.transactionType} />
                      </div>
                      <p className="font-bold text-foreground">{tx.itemName}</p>
                      <p className="text-muted-foreground">
                        Delta:{" "}
                        <strong className="text-foreground">
                          {tx.quantityDelta > 0
                            ? `+${tx.quantityDelta}`
                            : tx.quantityDelta}{" "}
                          {tx.unitShortLabel}
                        </strong>{" "}
                        ({tx.previousBalance} → {tx.resultingBalance})
                      </p>
                      <p className="text-muted-foreground">
                        {formatDateLabel(tx.transactionDate)} ·{" "}
                        {tx.purposeLabel ?? tx.reason ?? tx.referenceNo ?? "Ledger entry"}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>

      <InventoryItemDialog
        open={itemDialogOpen}
        onOpenChange={setItemDialogOpen}
        activePropertyId={propertyId}
        properties={properties}
        categoryOptions={categoryOptions}
        existingItemsCount={allPropertyItems.length}
        editingItem={editingItem}
        onSaved={handleSavedItem}
      />

      <InventoryMovementDialog
        open={movementOpen}
        onOpenChange={setMovementOpen}
        mode={movementMode}
        propertyId={propertyId}
        propertyName={activeProperty?.name ?? "StayNest Property"}
        activeItems={activeItemsForMovement}
        preselectedItemId={movementItemId}
        onCompleted={handleMovementCompleted}
      />

      <InventoryDetailsDrawer
        item={selectedItem}
        transactions={selectedItemTxs}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onEdit={handleOpenEdit}
        onStartMovement={handleStartMovement}
      />
    </div>
  );
}
