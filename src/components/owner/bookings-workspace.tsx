"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Eye,
  Inbox,
  Info,
  Phone,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { useOwnerContext } from "@/app/(owner)/admin/owner-context";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { useToast } from "@/components/feedback/toast";
import { BookingDetailsDrawer } from "@/components/owner/booking-details-drawer";
import { BookingFormDialog } from "@/components/owner/booking-form-dialog";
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
  bookingService,
  type BookingPaymentStatus,
  type OwnerBookingDto,
  type OwnerBookingListResultDto,
  type OwnerBookingSortOption,
  type OwnerBookingStatus,
  type OwnerPublicInquiryDto,
} from "@/modules/bookings";
import type { PaginationMeta } from "@/types/common";

const DEFAULT_PAGE_SIZE = 4;

export function BookingsWorkspace() {
  const { selectedPropertyId, properties } = useOwnerContext();
  const { notify } = useToast();
  const searchParams = useSearchParams();
  const intentParam = searchParams.get("intent");

  // Active tab & filters
  const [activeTab, setActiveTab] = React.useState<"bookings" | "inquiries">("bookings");
  const [searchText, setSearchText] = React.useState("");
  const [bookingStatusFilter, setBookingStatusFilter] = React.useState<
    OwnerBookingStatus | "ALL"
  >("ALL");
  const [paymentStatusFilter, setPaymentStatusFilter] = React.useState<
    BookingPaymentStatus | "ALL"
  >("ALL");
  const [roomCategoryFilter, setRoomCategoryFilter] = React.useState("ALL");
  const [moveInDateFilter, setMoveInDateFilter] = React.useState("");
  const [sortOption, setSortOption] = React.useState<OwnerBookingSortOption>("created_desc");
  const [page, setPage] = React.useState(1);

  // Data state
  const [bookingData, setBookingData] = React.useState<OwnerBookingListResultDto | null>(
    null,
  );
  const [pagination, setPagination] = React.useState<PaginationMeta | undefined>(undefined);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [refreshToken, setRefreshToken] = React.useState(0);
  const [loadedQueryKey, setLoadedQueryKey] = React.useState<string>("");

  // Dialog & Drawer state
  const [formOpen, setFormOpen] = React.useState(false);
  const [convertingInquiry, setConvertingInquiry] =
    React.useState<OwnerPublicInquiryDto | null>(null);
  const [selectedBooking, setSelectedBooking] = React.useState<OwnerBookingDto | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const activeProperty =
    properties.find((p) => p.id === selectedPropertyId) ?? properties[0];

  // Auto-open Add Booking dialog once when navigated with ?intent=new
  const handledIntentRef = React.useRef(false);
  React.useEffect(() => {
    if (
      intentParam === "new" &&
      !handledIntentRef.current &&
      selectedPropertyId &&
      bookingData &&
      bookingData.roomCategories.length > 0
    ) {
      handledIntentRef.current = true;
      Promise.resolve().then(() => {
        setConvertingInquiry(null);
        setFormOpen(true);
      });
    }
  }, [intentParam, selectedPropertyId, bookingData]);

  // Reset pagination cleanly when property changes
  const prevPropertyRef = React.useRef<string>(selectedPropertyId);
  React.useEffect(() => {
    if (prevPropertyRef.current && prevPropertyRef.current !== selectedPropertyId) {
      prevPropertyRef.current = selectedPropertyId;
      Promise.resolve().then(() => {
        setPage(1);
        setRoomCategoryFilter("ALL");
      });
    } else {
      prevPropertyRef.current = selectedPropertyId;
    }
  }, [selectedPropertyId]);

  const currentQueryKey = `${selectedPropertyId}|${searchText}|${bookingStatusFilter}|${paymentStatusFilter}|${roomCategoryFilter}|${moveInDateFilter}|${sortOption}|${page}|${refreshToken}`;
  const isLoading =
    !selectedPropertyId || (!errorMessage && loadedQueryKey !== currentQueryKey);

  React.useEffect(() => {
    if (!selectedPropertyId) return;
    let active = true;
    const keySnapshot = `${selectedPropertyId}|${searchText}|${bookingStatusFilter}|${paymentStatusFilter}|${roomCategoryFilter}|${moveInDateFilter}|${sortOption}|${page}|${refreshToken}`;

    async function fetchBookings() {
      const res = await bookingService.listOwnerBookings({
        propertyId: selectedPropertyId,
        search: searchText,
        bookingStatus: bookingStatusFilter,
        paymentStatus: paymentStatusFilter,
        roomCategoryId: roomCategoryFilter,
        moveInDateFilter,
        sort: sortOption,
        page,
        pageSize: DEFAULT_PAGE_SIZE,
      });

      if (!active) return;

      if (!res.success) {
        setErrorMessage(res.error.message);
        setRequestId(res.requestId);
        setLoadedQueryKey(keySnapshot);
        return;
      }

      setErrorMessage(null);
      setRequestId(res.requestId);
      setBookingData(res.data);
      setPagination(res.meta?.pagination);
      setLoadedQueryKey(keySnapshot);
    }

    void fetchBookings();
    return () => {
      active = false;
    };
  }, [
    selectedPropertyId,
    searchText,
    bookingStatusFilter,
    paymentStatusFilter,
    roomCategoryFilter,
    moveInDateFilter,
    sortOption,
    page,
    refreshToken,
  ]);

  const hasActiveFilters =
    searchText.trim().length > 0 ||
    bookingStatusFilter !== "ALL" ||
    paymentStatusFilter !== "ALL" ||
    roomCategoryFilter !== "ALL" ||
    moveInDateFilter.trim().length > 0 ||
    sortOption !== "created_desc";

  const handleResetFilters = () => {
    setSearchText("");
    setBookingStatusFilter("ALL");
    setPaymentStatusFilter("ALL");
    setRoomCategoryFilter("ALL");
    setMoveInDateFilter("");
    setSortOption("created_desc");
    setPage(1);
  };

  const handleOpenCreate = () => {
    setConvertingInquiry(null);
    setFormOpen(true);
  };

  const handleOpenConvertInquiry = (inquiry: OwnerPublicInquiryDto) => {
    setConvertingInquiry(inquiry);
    setFormOpen(true);
  };

  const handleOpenDetails = (booking: OwnerBookingDto) => {
    setSelectedBooking(booking);
    setDrawerOpen(true);
  };

  const handleOpenBookingById = async (bookingId: string) => {
    if (!selectedPropertyId) return;
    const res = await bookingService.getOwnerBookingById(selectedPropertyId, bookingId);
    if (res.success) {
      setSelectedBooking(res.data);
      setDrawerOpen(true);
    }
  };

  const handleBookingCreated = (created: OwnerBookingDto) => {
    notify({
      title: `Booking ${created.bookingReference} recorded`,
      description: created.sourceInquiryReference
        ? `Linked to inquiry ${created.sourceInquiryReference} in mock session.`
        : "Saved in mock session storage (no live database is updated).",
    });
    setActiveTab("bookings");
    setPage(1);
    setRefreshToken((t) => t + 1);
  };

  const handleBookingUpdated = (updated: OwnerBookingDto, actionLabel: string) => {
    notify({
      title: `${updated.bookingReference} — ${actionLabel}`,
      description: `Status is now ${updated.bookingStatus.replaceAll("_", " ").toLowerCase()} (demo session).`,
    });
    setSelectedBooking(updated);
    setRefreshToken((t) => t + 1);
  };

  const columns: DataTableColumn<OwnerBookingDto>[] = [
    {
      key: "reference",
      header: "Booking Ref & Created",
      renderCell: (row) => (
        <div>
          <span className="staynest-money font-bold text-foreground">
            {row.bookingReference}
          </span>
          <span className="block text-xs text-muted-foreground">
            Created {formatDateLabel(row.createdAtIso)}
          </span>
          {row.sourceInquiryReference && (
            <span className="mt-0.5 inline-block text-[11px] font-medium text-primary">
              From {row.sourceInquiryReference}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "guest",
      header: "Guest & Contact",
      renderCell: (row) => (
        <div>
          <span className="font-semibold text-foreground">{row.guestName}</span>
          <span className="block staynest-money text-xs text-muted-foreground">
            {row.guestPhone}
          </span>
        </div>
      ),
    },
    {
      key: "propertyRoom",
      header: "Property, Category & Bed",
      renderCell: (row) => (
        <div>
          <span className="font-medium text-foreground">{row.roomCategoryName}</span>
          <span className="block text-xs text-muted-foreground">
            {row.propertyName} ·{" "}
            {row.assignedRoomNo
              ? `${row.assignedRoomNo}${row.assignedBedLabel ? ` · ${row.assignedBedLabel}` : ""}`
              : "Unassigned room/bed"}
          </span>
        </div>
      ),
    },
    {
      key: "dates",
      header: "Stay Dates",
      renderCell: (row) => (
        <div className="text-xs">
          <span className="block font-medium text-foreground">
            In: {formatDateLabel(row.moveInDate)}
          </span>
          <span className="block text-muted-foreground">
            Out:{" "}
            {row.expectedMoveOutDate
              ? formatDateLabel(row.expectedMoveOutDate)
              : "Open-ended"}
          </span>
        </div>
      ),
    },
    {
      key: "rent",
      header: "Monthly Rent",
      renderCell: (row) => (
        <span className="staynest-money font-bold text-foreground">
          {formatMoney(row.pricing.monthlyRent)}
        </span>
      ),
    },
    {
      key: "statuses",
      header: "Booking & Payment",
      renderCell: (row) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={row.bookingStatus} />
          <StatusBadge status={row.paymentStatus} />
        </div>
      ),
    },
    {
      key: "actions",
      header: "Action",
      className: "text-right",
      renderCell: (row) => (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => handleOpenDetails(row)}
          aria-label={`View booking ${row.bookingReference}`}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          View
        </Button>
      ),
    },
  ];

  const summary = bookingData?.summary;
  const inquiries = bookingData?.inquiries ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Owner / {summary?.property.name ?? activeProperty?.name ?? "Property"} / Bookings
            </p>
            <Badge variant="neutral" className="text-[10px]">
              Illustrative mock data
            </Badge>
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold text-foreground sm:text-3xl">
            Bookings
          </h1>
          <p className="mt-1 flex items-start gap-2 text-sm text-muted-foreground sm:items-center">
            <Building2
              className="mt-0.5 h-4 w-4 shrink-0 text-primary sm:mt-0"
              aria-hidden="true"
            />
            <span className="min-w-0">
              Managing{" "}
              <strong className="font-semibold text-foreground">
                {summary?.property.name ?? activeProperty?.name ?? "Selected property"}
              </strong>{" "}
              ({summary?.property.code ?? activeProperty?.code ?? "DEMO"}) — inquiry review,
              allocations &amp; stay transitions.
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
            Add Booking
          </Button>
        </div>
      </div>

      {/* 5 Summary Cards */}
      {summary && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Total bookings</p>
              <p className="mt-1.5 staynest-money text-2xl font-extrabold text-foreground">
                {summary.totalBookings}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">New / Pending</p>
              <p className="mt-1.5 staynest-money text-2xl font-extrabold text-warning">
                {summary.pendingCount + summary.unconvertedInquiriesCount}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {summary.pendingCount} pending · {summary.unconvertedInquiriesCount} inquiries
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Confirmed</p>
              <p className="mt-1.5 staynest-money text-2xl font-extrabold text-success">
                {summary.confirmedCount}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Upcoming check-ins</p>
              <p className="mt-1.5 staynest-money text-2xl font-extrabold text-primary">
                {summary.upcomingCheckInsCount}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Upcoming check-outs</p>
              <p className="mt-1.5 staynest-money text-2xl font-extrabold text-foreground">
                {summary.upcomingCheckOutsCount}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Privacy & Workflow Boundary Banner */}
      <Card className="border-primary/20 bg-secondary/35">
        <CardContent className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Booking lifecycle transitions enforce valid status rules and synchronize live
              bed states in Room Inventory. Payment statuses remain independent of
              confirmation.
            </p>
          </div>
          <Link
            href="/admin/rooms"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            Inspect Room Inventory
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </CardContent>
      </Card>

      {/* Bookings & Inquiries Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as "bookings" | "inquiries")}
      >
        <TabsList className="grid h-auto w-full grid-cols-2 sm:inline-flex sm:w-auto">
          <TabsTrigger
            value="bookings"
            className="min-h-[42px] px-2.5 text-xs sm:px-4 sm:text-sm"
          >
            <ClipboardList className="mr-1.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Bookings ({summary?.totalBookings ?? 0})</span>
          </TabsTrigger>
          <TabsTrigger
            value="inquiries"
            className="min-h-[42px] px-2.5 text-xs sm:px-4 sm:text-sm"
          >
            <Inbox className="mr-1.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Public Inquiries ({summary?.unconvertedInquiriesCount ?? 0} new)
            </span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: BOOKINGS LISTING */}
        <TabsContent value="bookings" className="space-y-4">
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
                    placeholder="Search booking reference, guest name, or phone..."
                    aria-label="Search bookings by reference, guest name, or phone"
                    className="pl-10"
                  />
                </div>

                <Select
                  value={sortOption}
                  onValueChange={(val) => {
                    setSortOption(val as OwnerBookingSortOption);
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label="Sort bookings">
                    <SelectValue placeholder="Sort bookings" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="created_desc">Newest created</SelectItem>
                    <SelectItem value="move_in_asc">Move-in: Soonest</SelectItem>
                    <SelectItem value="move_in_desc">Move-in: Latest</SelectItem>
                    <SelectItem value="rent_asc">Rent: Low to High</SelectItem>
                    <SelectItem value="rent_desc">Rent: High to Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Select
                  value={bookingStatusFilter}
                  onValueChange={(val) => {
                    setBookingStatusFilter(val as OwnerBookingStatus | "ALL");
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label="Filter by booking status">
                    <SelectValue placeholder="Booking status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All booking statuses</SelectItem>
                    <SelectItem value="INQUIRY">Inquiry</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                    <SelectItem value="CHECKED_IN">Checked In</SelectItem>
                    <SelectItem value="CHECKED_OUT">Checked Out</SelectItem>
                    <SelectItem value="CANCELLED">Cancelled</SelectItem>
                    <SelectItem value="REJECTED">Rejected</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={paymentStatusFilter}
                  onValueChange={(val) => {
                    setPaymentStatusFilter(val as BookingPaymentStatus | "ALL");
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label="Filter by payment status">
                    <SelectValue placeholder="Payment status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All payment statuses</SelectItem>
                    <SelectItem value="UNPAID">Unpaid</SelectItem>
                    <SelectItem value="PART_PAID">Partially Paid</SelectItem>
                    <SelectItem value="PAID">Paid</SelectItem>
                    <SelectItem value="REFUNDED">Refunded</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={roomCategoryFilter}
                  onValueChange={(val) => {
                    setRoomCategoryFilter(val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label="Filter by room category">
                    <SelectValue placeholder="Room category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All room categories</SelectItem>
                    {(bookingData?.roomCategories ?? []).map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="relative">
                  <Input
                    type="date"
                    value={moveInDateFilter}
                    onChange={(e) => {
                      setMoveInDateFilter(e.target.value);
                      setPage(1);
                    }}
                    aria-label="Filter by move-in date"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  Showing{" "}
                  <strong className="staynest-money font-semibold text-foreground">
                    {bookingData?.items.length ?? 0}
                  </strong>{" "}
                  of{" "}
                  <strong className="staynest-money font-semibold text-foreground">
                    {pagination?.totalItems ?? bookingData?.items.length ?? 0}
                  </strong>{" "}
                  matching bookings in{" "}
                  {summary?.property.name ?? activeProperty?.name ?? "property"}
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
              <div className="hidden md:block">
                <DataTable
                  columns={columns}
                  data={bookingData?.items ?? []}
                  getRowKey={(row) => row.id}
                  emptyTitle="No matching bookings found"
                  emptyDescription="Try clearing or adjusting your search, status, payment, category, or date filters."
                  emptyAction={
                    hasActiveFilters ? (
                      <Button type="button" variant="outline" onClick={handleResetFilters}>
                        Reset filters
                      </Button>
                    ) : (
                      <Button type="button" onClick={handleOpenCreate}>
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Add Booking
                      </Button>
                    )
                  }
                  pagination={pagination}
                  onPageChange={(nextPage) => setPage(nextPage)}
                />
              </div>

              <div className="space-y-3 md:hidden">
                {(bookingData?.items ?? []).length === 0 ? (
                  <Card>
                    <CardContent className="space-y-3 p-6 text-center">
                      <ClipboardList
                        className="mx-auto h-8 w-8 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <p className="text-base font-bold text-foreground">
                        No matching bookings found
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Adjust or reset active filters to view bookings for this property.
                      </p>
                      {hasActiveFilters && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleResetFilters}
                        >
                          Reset filters
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  <>
                    {(bookingData?.items ?? []).map((row) => (
                      <Card key={row.id}>
                        <CardContent className="space-y-3 p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="staynest-money text-sm font-extrabold text-foreground">
                                {row.bookingReference}
                              </p>
                              <p className="text-xs font-semibold text-foreground">
                                {row.guestName} ·{" "}
                                <span className="staynest-money text-muted-foreground">
                                  {row.guestPhone}
                                </span>
                              </p>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <StatusBadge status={row.bookingStatus} />
                              <StatusBadge status={row.paymentStatus} />
                            </div>
                          </div>

                          <div className="rounded-[12px] bg-muted/40 p-3 text-xs">
                            <p className="font-semibold text-foreground">
                              {row.roomCategoryName}
                            </p>
                            <p className="mt-0.5 text-muted-foreground">
                              {row.assignedRoomNo
                                ? `${row.assignedRoomNo}${row.assignedBedLabel ? ` · ${row.assignedBedLabel}` : ""}`
                                : "Room/bed unassigned"}{" "}
                              · Move-in {formatDateLabel(row.moveInDate)}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="staynest-money font-bold text-foreground">
                              {formatMoney(row.pricing.monthlyRent)} / mo
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenDetails(row)}
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              View
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {pagination && (
                      <Pagination
                        meta={pagination}
                        onPageChange={(nextPage) => setPage(nextPage)}
                      />
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </TabsContent>

        {/* TAB 2: PUBLIC INQUIRIES CONVERSION QUEUE */}
        <TabsContent value="inquiries" className="space-y-4">
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Public inquiries submitted on{" "}
                <strong className="font-semibold text-foreground">
                  {summary?.property.name ?? activeProperty?.name}
                </strong>{" "}
                appear here for owner review. Converting preserves the original inquiry
                reference and blocks duplicate booking creation.
              </p>
              <Badge variant="lilac" className="shrink-0">
                Inquiry → Pending Booking
              </Badge>
            </CardContent>
          </Card>

          {inquiries.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                No public inquiries recorded yet for{" "}
                {summary?.property.name ?? activeProperty?.name}.
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {inquiries.map((inq) => {
                const isConverted = inq.conversionStatus === "CONVERTED";
                return (
                  <Card key={inq.id}>
                    <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="staynest-money text-sm font-extrabold text-foreground">
                              {inq.inquiryReferenceId}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {inq.modeLabel} · Received {formatDateLabel(inq.createdAtIso)}
                            </p>
                          </div>
                          <StatusBadge status={inq.conversionStatus} />
                        </div>

                        <div className="rounded-[12px] bg-muted/40 p-3 text-xs space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-foreground">{inq.fullName}</span>
                            <span className="inline-flex items-center gap-1 staynest-money text-muted-foreground">
                              <Phone className="h-3 w-3 text-primary" aria-hidden="true" />
                              {inq.phone}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <BedDouble className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                              {inq.roomCategoryName}
                            </span>
                            {inq.preferredMoveInDate && (
                              <span className="inline-flex items-center gap-1">
                                <CalendarDays className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                Move-in: {formatDateLabel(inq.preferredMoveInDate)}
                              </span>
                            )}
                          </div>
                        </div>

                        {inq.notes && (
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            &ldquo;{inq.notes}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                        {isConverted && inq.convertedBookingId ? (
                          <>
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                              Linked to {inq.convertedBookingReference}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                void handleOpenBookingById(inq.convertedBookingId!)
                              }
                            >
                              View Booking
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          </>
                        ) : (
                          <>
                            <span className="text-[11px] text-muted-foreground">
                              Creates Pending review booking
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleOpenConvertInquiry(inq)}
                            >
                              Convert to Booking
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Add / Convert Booking Dialog */}
      {selectedPropertyId && bookingData && (
        <BookingFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          propertyId={selectedPropertyId}
          propertyName={summary?.property.name ?? activeProperty?.name ?? "Property"}
          roomCategories={bookingData.roomCategories}
          sourceInquiry={convertingInquiry}
          onCreated={handleBookingCreated}
        />
      )}

      {/* Booking Details & Lifecycle Drawer */}
      <BookingDetailsDrawer
        booking={selectedBooking}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onUpdated={handleBookingUpdated}
      />
    </div>
  );
}
