"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BedDouble,
  Building2,
  CheckCircle2,
  Eye,
  FileEdit,
  Info,
  Pencil,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { useOwnerContext } from "@/app/(owner)/admin/owner-context";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { useToast } from "@/components/feedback/toast";
import { RoomDetailsDrawer } from "@/components/owner/room-details-drawer";
import { RoomInventoryFormDialog } from "@/components/owner/room-inventory-form-dialog";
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
import { formatMoney } from "@/lib/utils/format";
import { masterService } from "@/modules/properties";
import {
  roomCatalogService,
  type OwnerPhysicalRoomDto,
  type OwnerRoomInventoryResultDto,
  type OwnerRoomSortOption,
  type RoomListingStatus,
} from "@/modules/rooms";
import type { PaginationMeta } from "@/types/common";
import type { DynamicMasterOptionDto } from "@/types/entities";

const DEFAULT_PAGE_SIZE = 4;

export function RoomsInventoryWorkspace() {
  const { selectedPropertyId, properties } = useOwnerContext();
  const { notify } = useToast();

  // Filter / query state
  const [searchText, setSearchText] = React.useState("");
  const [roomTypeCode, setRoomTypeCode] = React.useState("ALL");
  const [sharingCode, setSharingCode] = React.useState("ALL");
  const [coolingCode, setCoolingCode] = React.useState("ALL");
  const [listingStatus, setListingStatus] = React.useState<RoomListingStatus | "ALL">("ALL");
  const [sortOption, setSortOption] = React.useState<OwnerRoomSortOption>("room_asc");
  const [page, setPage] = React.useState(1);

  // Master options from masterService (never hardcoded)
  const [roomTypeOptions, setRoomTypeOptions] = React.useState<DynamicMasterOptionDto[]>([]);
  const [sharingOptions, setSharingOptions] = React.useState<DynamicMasterOptionDto[]>([]);
  const [coolingOptions, setCoolingOptions] = React.useState<DynamicMasterOptionDto[]>([]);

  // Inventory query state
  const [inventoryData, setInventoryData] =
    React.useState<OwnerRoomInventoryResultDto | null>(null);
  const [pagination, setPagination] = React.useState<PaginationMeta | undefined>(undefined);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [refreshToken, setRefreshToken] = React.useState(0);
  const [loadedQueryKey, setLoadedQueryKey] = React.useState<string>("");

  // Dialog & Drawer state
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingRoom, setEditingRoom] = React.useState<OwnerPhysicalRoomDto | null>(null);
  const [viewingRoom, setViewingRoom] = React.useState<OwnerPhysicalRoomDto | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const activeProperty =
    properties.find((p) => p.id === selectedPropertyId) ?? properties[0];

  // Reset pagination cleanly when property changes
  const prevPropertyRef = React.useRef<string>(selectedPropertyId);
  React.useEffect(() => {
    if (prevPropertyRef.current && prevPropertyRef.current !== selectedPropertyId) {
      prevPropertyRef.current = selectedPropertyId;
      // Avoid cascading state on first mount; defer page reset microtask only on actual switch
      Promise.resolve().then(() => setPage(1));
    } else {
      prevPropertyRef.current = selectedPropertyId;
    }
  }, [selectedPropertyId]);

  React.useEffect(() => {
    let active = true;
    async function loadMasters() {
      const [rtRes, shRes, coolRes] = await Promise.all([
        masterService.listByGroup("ROOM_TYPE", true),
        masterService.listByGroup("ROOM_CATEGORY", true),
        masterService.listByGroup("COOLING_TYPE", true),
      ]);
      if (!active) return;
      if (rtRes.success) setRoomTypeOptions(rtRes.data);
      if (shRes.success) setSharingOptions(shRes.data);
      if (coolRes.success) setCoolingOptions(coolRes.data);
    }
    void loadMasters();
    return () => {
      active = false;
    };
  }, []);

  const currentQueryKey = `${selectedPropertyId}|${searchText}|${roomTypeCode}|${sharingCode}|${coolingCode}|${listingStatus}|${sortOption}|${page}|${refreshToken}`;
  const isLoading =
    !selectedPropertyId || (!errorMessage && loadedQueryKey !== currentQueryKey);

  React.useEffect(() => {
    if (!selectedPropertyId) return;
    let active = true;
    const queryKeySnapshot = `${selectedPropertyId}|${searchText}|${roomTypeCode}|${sharingCode}|${coolingCode}|${listingStatus}|${sortOption}|${page}|${refreshToken}`;

    async function fetchInventory() {
      const res = await roomCatalogService.listOwnerRooms({
        propertyId: selectedPropertyId,
        search: searchText,
        roomTypeCode,
        sharingCode,
        coolingCode,
        listingStatus,
        sort: sortOption,
        page,
        pageSize: DEFAULT_PAGE_SIZE,
      });

      if (!active) return;

      if (!res.success) {
        setErrorMessage(res.error.message);
        setRequestId(res.requestId);
        setLoadedQueryKey(queryKeySnapshot);
        return;
      }

      setErrorMessage(null);
      setRequestId(res.requestId);
      setInventoryData(res.data);
      setPagination(res.meta?.pagination);
      setLoadedQueryKey(queryKeySnapshot);
    }

    void fetchInventory();
    return () => {
      active = false;
    };
  }, [
    selectedPropertyId,
    searchText,
    roomTypeCode,
    sharingCode,
    coolingCode,
    listingStatus,
    sortOption,
    page,
    refreshToken,
  ]);

  const hasActiveFilters =
    searchText.trim().length > 0 ||
    roomTypeCode !== "ALL" ||
    sharingCode !== "ALL" ||
    coolingCode !== "ALL" ||
    listingStatus !== "ALL" ||
    sortOption !== "room_asc";

  const handleResetFilters = () => {
    setSearchText("");
    setRoomTypeCode("ALL");
    setSharingCode("ALL");
    setCoolingCode("ALL");
    setListingStatus("ALL");
    setSortOption("room_asc");
    setPage(1);
  };

  const handleOpenCreate = () => {
    setEditingRoom(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (room: OwnerPhysicalRoomDto) => {
    setEditingRoom(room);
    setFormOpen(true);
  };

  const handleOpenView = (room: OwnerPhysicalRoomDto) => {
    setViewingRoom(room);
    setDrawerOpen(true);
  };

  const handleRoomSaved = (savedRoom: OwnerPhysicalRoomDto, mode: "create" | "edit") => {
    notify({
      title: mode === "edit" ? `${savedRoom.roomNo} updated` : `${savedRoom.roomNo} added`,
      description:
        "Saved to mock session inventory (no live database is connected in this phase).",
    });
    if (viewingRoom?.id === savedRoom.id) {
      setViewingRoom(savedRoom);
    }
    setPage(1);
    setRefreshToken((t) => t + 1);
  };

  const columns: DataTableColumn<OwnerPhysicalRoomDto>[] = [
    {
      key: "roomNo",
      header: "Room",
      renderCell: (row) => (
        <div>
          <span className="font-bold text-foreground">{row.roomNo}</span>
          <span className="block text-xs text-muted-foreground">
            {row.floorLabel} · {row.roomTypeLabel}
          </span>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category & Config",
      renderCell: (row) => (
        <div>
          <span className="font-medium text-foreground">{row.roomCategoryName}</span>
          <span className="block text-xs text-muted-foreground">
            {row.sharingLabel} · {row.coolingLabel} ·{" "}
            {row.occupancyMode === "EXCLUSIVE_ROOM" ? "Exclusive room" : "Per bed"}
          </span>
        </div>
      ),
    },
    {
      key: "beds",
      header: "Beds Summary",
      renderCell: (row) => (
        <div>
          <span className="staynest-money font-semibold text-foreground">
            {row.bedSummary.totalBeds} {row.bedSummary.totalBeds === 1 ? "bed" : "beds"}
          </span>
          <span className="block staynest-money text-xs text-muted-foreground">
            {row.bedSummary.availableBeds} avail · {row.bedSummary.occupiedBeds} occup
            {row.bedSummary.heldBeds > 0 ? ` · ${row.bedSummary.heldBeds} held` : ""}
            {row.bedSummary.blockedBeds > 0 ? ` · ${row.bedSummary.blockedBeds} blocked` : ""}
          </span>
        </div>
      ),
    },
    {
      key: "monthlyRent",
      header: "Monthly Rent",
      renderCell: (row) => (
        <span className="staynest-money font-bold text-foreground">
          {formatMoney(row.monthlyRent)}
        </span>
      ),
    },
    {
      key: "listingStatus",
      header: "Listing",
      renderCell: (row) => <StatusBadge status={row.listingStatus} />,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      renderCell: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleOpenView(row)}
            aria-label={`View details for ${row.roomNo}`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            View
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => handleOpenEdit(row)}
            aria-label={`Edit ${row.roomNo}`}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
        </div>
      ),
    },
  ];

  const summary = inventoryData?.summary;

  return (
    <div className="space-y-6">
      {/* Page Header & Explicit Property Context */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Owner / {summary?.property.name ?? activeProperty?.name ?? "Property"} / Rooms
            </p>
            <Badge variant="neutral" className="text-[10px]">
              Illustrative mock data
            </Badge>
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold text-foreground sm:text-3xl">
            Rooms &amp; Inventory
          </h1>
          <p className="mt-1 flex items-start gap-2 text-sm text-muted-foreground sm:items-center">
            <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary sm:mt-0" aria-hidden="true" />
            <span className="min-w-0">
              Managing{" "}
              <strong className="font-semibold text-foreground">
                {summary?.property.name ?? activeProperty?.name ?? "Selected property"}
              </strong>{" "}
              ({summary?.property.code ?? activeProperty?.code ?? "DEMO"} ·{" "}
              {summary?.property.locality ?? activeProperty?.locality ?? ""})
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Overview
            </Link>
          </Button>
          <Button type="button" onClick={handleOpenCreate} disabled={!selectedPropertyId}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Room
          </Button>
        </div>
      </div>

      {/* Inventory Metrics Summary */}
      {summary && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Total rooms</p>
              <p className="mt-1.5 staynest-money text-2xl font-extrabold text-foreground">
                {summary.totalRooms}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Published rooms</p>
              <p className="mt-1.5 flex items-center gap-1.5 staynest-money text-2xl font-extrabold text-success">
                {summary.publishedRooms}
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Draft / unlisted</p>
              <p className="mt-1.5 flex items-center gap-1.5 staynest-money text-2xl font-extrabold text-foreground">
                {summary.draftOrUnlistedRooms}
                <FileEdit className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Total beds</p>
              <p className="mt-1.5 staynest-money text-2xl font-extrabold text-foreground">
                {summary.totalBeds}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Available beds</p>
              <p className="mt-1.5 staynest-money text-2xl font-extrabold text-success">
                {summary.availableBeds}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Occupied beds</p>
              <p className="mt-1.5 staynest-money text-2xl font-extrabold text-primary">
                {summary.occupiedBeds}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Architecture & Privacy Note */}
      <Card className="border-primary/20 bg-secondary/35">
        <CardContent className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Physical rooms link to bookable{" "}
              <strong className="font-semibold text-foreground">Room Categories</strong> and
              derive bed counts strictly from individual{" "}
              <strong className="font-semibold text-foreground">Bed</strong> statuses (no
              resident PII or inferred image occupancy).
            </p>
          </div>
          <Badge variant="lilac" className="self-start shrink-0 sm:self-center">
            Privacy-safe demo
          </Badge>
        </CardContent>
      </Card>

      {/* Search, Filters & Sorting */}
      <Card>
        <CardContent className="space-y-3.5 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={searchText}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by room number, floor, or category..."
                aria-label="Search rooms by number or category"
                className="pl-10"
              />
            </div>

            <Select
              value={sortOption}
              onValueChange={(val) => {
                setSortOption(val as OwnerRoomSortOption);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Sort rooms">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="room_asc">Room: A to Z</SelectItem>
                <SelectItem value="room_desc">Room: Z to A</SelectItem>
                <SelectItem value="rent_asc">Rent: Low to High</SelectItem>
                <SelectItem value="rent_desc">Rent: High to Low</SelectItem>
                <SelectItem value="available_desc">Most available beds</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              value={roomTypeCode}
              onValueChange={(val) => {
                setRoomTypeCode(val);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by room type">
                <SelectValue placeholder="Room type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All room types</SelectItem>
                {roomTypeOptions.map((opt) => (
                  <SelectItem key={opt.id} value={opt.code}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={sharingCode}
              onValueChange={(val) => {
                setSharingCode(val);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by sharing type">
                <SelectValue placeholder="Sharing" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All sharing types</SelectItem>
                {sharingOptions.map((opt) => (
                  <SelectItem key={opt.id} value={opt.code}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={coolingCode}
              onValueChange={(val) => {
                setCoolingCode(val);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by cooling type">
                <SelectValue placeholder="Cooling" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">AC &amp; Non-AC</SelectItem>
                {coolingOptions.map((opt) => (
                  <SelectItem key={opt.id} value={opt.code}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={listingStatus}
              onValueChange={(val) => {
                setListingStatus(val as RoomListingStatus | "ALL");
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by listing status">
                <SelectValue placeholder="Listing status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                <SelectItem value="PUBLISHED">Published</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="UNLISTED">Unlisted</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Showing{" "}
              <strong className="staynest-money font-semibold text-foreground">
                {inventoryData?.items.length ?? 0}
              </strong>{" "}
              of{" "}
              <strong className="staynest-money font-semibold text-foreground">
                {pagination?.totalItems ?? inventoryData?.items.length ?? 0}
              </strong>{" "}
              matching rooms in {summary?.property.name ?? activeProperty?.name ?? "property"}
            </span>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Inventory Listing */}
      {errorMessage ? (
        <ErrorState
          message={errorMessage}
          requestId={requestId}
          onRetry={() => setRefreshToken((t) => t + 1)}
        />
      ) : isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <>
          {/* Desktop / Tablet Table */}
          <div className="hidden md:block">
            <DataTable
              columns={columns}
              data={inventoryData?.items ?? []}
              getRowKey={(row) => row.id}
              emptyTitle="No matching rooms found"
              emptyDescription="Try clearing or adjusting your room search, sharing, cooling, or listing status filters."
              emptyAction={
                hasActiveFilters ? (
                  <Button type="button" variant="outline" onClick={handleResetFilters}>
                    Reset filters
                  </Button>
                ) : (
                  <Button type="button" onClick={handleOpenCreate}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add Room
                  </Button>
                )
              }
              pagination={pagination}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {(inventoryData?.items ?? []).length === 0 ? (
              <Card>
                <CardContent className="space-y-3 p-6 text-center">
                  <BedDouble
                    className="mx-auto h-8 w-8 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <p className="text-base font-bold text-foreground">
                    No matching rooms found
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Try adjusting or resetting your active search and filter controls.
                  </p>
                  <div className="pt-1">
                    {hasActiveFilters ? (
                      <Button type="button" variant="outline" onClick={handleResetFilters}>
                        Reset filters
                      </Button>
                    ) : (
                      <Button type="button" onClick={handleOpenCreate}>
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Add Room
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <>
                {(inventoryData?.items ?? []).map((row) => (
                  <Card key={row.id}>
                    <CardContent className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-base font-bold text-foreground">{row.roomNo}</p>
                          <p className="text-xs text-muted-foreground">
                            {row.floorLabel} · {row.roomTypeLabel}
                          </p>
                        </div>
                        <StatusBadge status={row.listingStatus} />
                      </div>

                      <div className="rounded-[12px] bg-muted/40 p-3 text-xs">
                        <p className="font-semibold text-foreground">{row.roomCategoryName}</p>
                        <p className="mt-0.5 text-muted-foreground">
                          {row.sharingLabel} · {row.coolingLabel} ·{" "}
                          {row.occupancyMode === "EXCLUSIVE_ROOM"
                            ? "Exclusive room"
                            : "Per bed"}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="staynest-money text-muted-foreground">
                          <strong className="font-semibold text-foreground">
                            {row.bedSummary.totalBeds}
                          </strong>{" "}
                          beds ({row.bedSummary.availableBeds} avail ·{" "}
                          {row.bedSummary.occupiedBeds} occup
                          {row.bedSummary.blockedBeds > 0
                            ? ` · ${row.bedSummary.blockedBeds} blocked`
                            : ""}
                          )
                        </span>
                        <span className="staynest-money text-sm font-extrabold text-foreground">
                          {formatMoney(row.monthlyRent)} / mo
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenView(row)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          View
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => handleOpenEdit(row)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {pagination && (
                  <Pagination meta={pagination} onPageChange={(nextPage) => setPage(nextPage)} />
                )}
              </>
            )}
          </div>
        </>
      )}

      {/* Add / Edit Room Dialog */}
      {selectedPropertyId && (
        <RoomInventoryFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          propertyId={selectedPropertyId}
          propertyName={summary?.property.name ?? activeProperty?.name ?? "Property"}
          editingRoom={editingRoom}
          roomCategories={inventoryData?.roomCategories ?? []}
          roomTypeOptions={roomTypeOptions}
          sharingOptions={sharingOptions}
          coolingOptions={coolingOptions}
          onSaved={handleRoomSaved}
        />
      )}

      {/* Room Details & Bed Drawer */}
      <RoomDetailsDrawer
        room={viewingRoom}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onEdit={(room) => handleOpenEdit(room)}
      />
    </div>
  );
}
