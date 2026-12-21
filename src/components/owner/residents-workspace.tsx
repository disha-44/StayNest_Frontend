"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BedDouble,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Eye,
  Inbox,
  Info,
  Phone,
  Plus,
  RotateCcw,
  Search,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { useOwnerContext } from "@/app/(owner)/admin/owner-context";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { useToast } from "@/components/feedback/toast";
import { ResidentDetailsDrawer } from "@/components/owner/resident-details-drawer";
import { ResidentFormDialog } from "@/components/owner/resident-form-dialog";
import { OwnerCheckoutTab } from "@/components/owner/resident-checkout-workspace";
import { OwnerOnboardingCheckInTab } from "@/components/owner/resident-onboarding-checkin-workspace";
import { OwnerRenewalsTab } from "@/components/owner/resident-renewal-workspace";
import { OwnerMoveOutRequestsTab } from "@/components/owner/resident-request-review-dialogs";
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
  residentService,
  type OwnerBookingDto,
  type OwnerCheckoutFilterStatus,
  type OwnerCheckoutListResultDto,
  type OwnerMoveOutRequestListResultDto,
  type OwnerOnboardingFilterStatus,
  type OwnerOnboardingListResultDto,
  type OwnerRenewalFilterStatus,
  type OwnerRenewalListResultDto,
  type OwnerRequestReviewFilterStatus,
  type OwnerResidentDto,
  type OwnerResidentListResultDto,
  type OwnerResidentSortOption,
  type OwnerResidentStatus,
} from "@/modules/residents";
import type { PaginationMeta } from "@/types/common";

const DEFAULT_PAGE_SIZE = 4;

export function ResidentsWorkspace() {
  const { selectedPropertyId, properties } = useOwnerContext();
  const { notify } = useToast();
  const searchParams = useSearchParams();
  const onboardBookingParam = searchParams.get("onboardBookingId");

  const [activeTab, setActiveTab] = React.useState<
    | "residents"
    | "onboarding"
    | "check-in"
    | "renewals"
    | "move-out-requests"
    | "checkout"
  >("residents");
  const [renewalStatusFilter, setRenewalStatusFilter] =
    React.useState<OwnerRenewalFilterStatus>("ALL");
  const [renewalSearchText, setRenewalSearchText] = React.useState("");
  const [renewalsData, setRenewalsData] =
    React.useState<OwnerRenewalListResultDto | null>(null);
  const [onboardingCheckInStatusFilter, setOnboardingCheckInStatusFilter] =
    React.useState<OwnerOnboardingFilterStatus>("ALL");
  const [onboardingCheckInSearchText, setOnboardingCheckInSearchText] =
    React.useState("");
  const [onboardingCheckInData, setOnboardingCheckInData] =
    React.useState<OwnerOnboardingListResultDto | null>(null);
  const [moveOutStatusFilter, setMoveOutStatusFilter] =
    React.useState<OwnerRequestReviewFilterStatus>("ALL");
  const [moveOutSearchText, setMoveOutSearchText] = React.useState("");
  const [moveOutRequestsData, setMoveOutRequestsData] =
    React.useState<OwnerMoveOutRequestListResultDto | null>(null);
  const [checkoutStatusFilter, setCheckoutStatusFilter] =
    React.useState<OwnerCheckoutFilterStatus>("ALL");
  const [checkoutSearchText, setCheckoutSearchText] = React.useState("");
  const [checkoutsData, setCheckoutsData] =
    React.useState<OwnerCheckoutListResultDto | null>(null);
  const [searchText, setSearchText] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<
    OwnerResidentStatus | "ALL"
  >("ALL");
  const [roomCategoryFilter, setRoomCategoryFilter] = React.useState("ALL");
  const [moveInFrom, setMoveInFrom] = React.useState("");
  const [moveInTo, setMoveInTo] = React.useState("");
  const [moveOutFrom, setMoveOutFrom] = React.useState("");
  const [moveOutTo, setMoveOutTo] = React.useState("");
  const [sortOption, setSortOption] =
    React.useState<OwnerResidentSortOption>("updated_desc");
  const [page, setPage] = React.useState(1);

  const [residentData, setResidentData] =
    React.useState<OwnerResidentListResultDto | null>(null);
  const [pagination, setPagination] = React.useState<PaginationMeta | undefined>(
    undefined,
  );
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [refreshToken, setRefreshToken] = React.useState(0);
  const [loadedQueryKey, setLoadedQueryKey] = React.useState("");

  // Dialog & Drawer state
  const [formOpen, setFormOpen] = React.useState(false);
  const [onboardingBooking, setOnboardingBooking] =
    React.useState<OwnerBookingDto | null>(null);
  const [editingResident, setEditingResident] =
    React.useState<OwnerResidentDto | null>(null);
  const [selectedResident, setSelectedResident] =
    React.useState<OwnerResidentDto | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const handledBookingParamRef = React.useRef<string | null>(null);

  const activeProperty =
    properties.find((p) => p.id === selectedPropertyId) ?? properties[0];
  const propertyId = activeProperty?.id ?? "";

  const currentQueryKey = `${propertyId}|${searchText}|${statusFilter}|${roomCategoryFilter}|${moveInFrom}|${moveInTo}|${moveOutFrom}|${moveOutTo}|${sortOption}|${page}|${refreshToken}`;
  const isLoading = loadedQueryKey !== currentQueryKey;

  React.useEffect(() => {
    if (!propertyId) return;
    let active = true;

    Promise.all([
      residentService.listOwnerResidents({
        propertyId,
        search: searchText || undefined,
        residentStatus: statusFilter,
        roomCategoryId:
          roomCategoryFilter === "ALL" ? undefined : roomCategoryFilter,
        moveInFrom: moveInFrom || undefined,
        moveInTo: moveInTo || undefined,
        moveOutFrom: moveOutFrom || undefined,
        moveOutTo: moveOutTo || undefined,
        sort: sortOption,
        page,
        pageSize: DEFAULT_PAGE_SIZE,
      }),
      residentService.listOwnerMoveOutRequests(propertyId, {
        search: moveOutSearchText || undefined,
        status: moveOutStatusFilter,
      }),
      residentService.listOwnerCheckouts(propertyId, {
        search: checkoutSearchText || undefined,
        status: checkoutStatusFilter,
      }),
      residentService.listOwnerOnboarding(propertyId, {
        search: onboardingCheckInSearchText || undefined,
        status: onboardingCheckInStatusFilter,
      }),
      residentService.listOwnerRenewals(propertyId, {
        search: renewalSearchText || undefined,
        status: renewalStatusFilter,
      }),
    ]).then(([res, morRes, coRes, onbRes, renRes]) => {
        if (!active) return;
        if (morRes.success) {
          setMoveOutRequestsData(morRes.data);
        }
        if (coRes.success) {
          setCheckoutsData(coRes.data);
        }
        if (onbRes.success) {
          setOnboardingCheckInData(onbRes.data);
        }
        if (renRes.success) {
          setRenewalsData(renRes.data);
        }
        setRequestId(res.requestId);
        if (!res.success) {
          setErrorMessage(
            res.error?.message ?? "Unable to load residents for this property.",
          );
          setLoadedQueryKey(currentQueryKey);
          return;
        }

        if (!res.data) {
          setErrorMessage("Unable to load residents for this property.");
          setLoadedQueryKey(currentQueryKey);
          return;
        }

        setErrorMessage(null);
        setResidentData(res.data);
        setPagination(res.meta?.pagination as PaginationMeta | undefined);
        setLoadedQueryKey(currentQueryKey);

        setSelectedResident((prev) => {
          if (!prev) return null;
          return res.data!.items.find((r) => r.id === prev.id) ?? prev;
        });

        if (
          onboardBookingParam &&
          handledBookingParamRef.current !== onboardBookingParam
        ) {
          handledBookingParamRef.current = onboardBookingParam;
          const matched = res.data.eligibleBookings.find(
            (b) => b.id === onboardBookingParam,
          );
          if (matched) {
            setEditingResident(null);
            setOnboardingBooking(matched);
            setFormOpen(true);
          }
        }
      });

    return () => {
      active = false;
    };
  }, [
    propertyId,
    searchText,
    statusFilter,
    roomCategoryFilter,
    moveInFrom,
    moveInTo,
    moveOutFrom,
    moveOutTo,
    sortOption,
    page,
    refreshToken,
    currentQueryKey,
    onboardBookingParam,
    moveOutSearchText,
    moveOutStatusFilter,
    checkoutSearchText,
    checkoutStatusFilter,
    onboardingCheckInSearchText,
    onboardingCheckInStatusFilter,
    renewalSearchText,
    renewalStatusFilter,
  ]);

  const handleResetFilters = () => {
    setSearchText("");
    setStatusFilter("ALL");
    setRoomCategoryFilter("ALL");
    setMoveInFrom("");
    setMoveInTo("");
    setMoveOutFrom("");
    setMoveOutTo("");
    setSortOption("updated_desc");
    setPage(1);
  };

  const hasActiveFilters =
    searchText.trim() !== "" ||
    statusFilter !== "ALL" ||
    roomCategoryFilter !== "ALL" ||
    moveInFrom !== "" ||
    moveInTo !== "" ||
    moveOutFrom !== "" ||
    moveOutTo !== "";

  const handleOpenManualAdd = () => {
    setOnboardingBooking(null);
    setEditingResident(null);
    setFormOpen(true);
  };

  const handleOpenOnboarding = (booking: OwnerBookingDto) => {
    setEditingResident(null);
    setOnboardingBooking(booking);
    setFormOpen(true);
  };

  const handleOpenEdit = (resident: OwnerResidentDto) => {
    setOnboardingBooking(null);
    setEditingResident(resident);
    setFormOpen(true);
  };

  const handleSavedResident = (
    saved: OwnerResidentDto,
    mode: "onboarding" | "create" | "edit",
  ) => {
    setFormOpen(false);
    setOnboardingBooking(null);
    setEditingResident(null);
    setActiveTab("residents");
    setSelectedResident(saved);
    setDrawerOpen(true);
    setPage(1);
    setRefreshToken((n) => n + 1);
    notify({
      variant: "success",
      title:
        mode === "onboarding"
          ? `Onboarded ${saved.residentReference}`
          : mode === "edit"
            ? `Updated ${saved.residentReference}`
            : `Added ${saved.residentReference}`,
      description:
        mode === "onboarding"
          ? `${saved.fullName} linked to booking ${saved.sourceBookingReference} (${saved.residentStatus === "ACTIVE" ? "Active" : "Reserved until Check-In"}).`
          : `${saved.fullName} saved cleanly in the demo resident directory.`,
    });
  };

  const handleOpenResidentDrawer = async (resident: OwnerResidentDto) => {
    setSelectedResident(resident);
    setDrawerOpen(true);
    const fresh = await residentService.getOwnerResidentById(
      propertyId,
      resident.id,
    );
    if (fresh.success && fresh.data) {
      setSelectedResident(fresh.data);
    }
  };

  const handleDrawerUpdated = (
    updated: OwnerResidentDto,
    actionLabel: string,
  ) => {
    setSelectedResident(updated);
    setRefreshToken((n) => n + 1);
    notify({
      variant: "success",
      title: `${updated.residentReference} · ${actionLabel}`,
      description:
        updated.residentStatus === "NOTICE_PERIOD"
          ? "Notice period logged. Assigned bed remains Occupied until final check-out completes."
          : updated.residentStatus === "MOVED_OUT"
            ? "Move-out completed and bed allocation released safely."
            : "Resident record updated cleanly.",
    });
  };

  const summary = residentData?.summary;
  const items = residentData?.items ?? [];
  const eligibleBookings = residentData?.eligibleBookings ?? [];
  const roomCategories = residentData?.roomCategories ?? [];

  const columns: DataTableColumn<OwnerResidentDto>[] = [
    {
      key: "resident",
      header: "Resident",
      renderCell: (row) => (
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-xs font-bold text-primary">
              {row.residentReference}
            </span>
            <Badge
              variant={row.origin === "BOOKING" ? "lilac" : "neutral"}
              className="px-1.5 py-0 text-[10px]"
            >
              {row.origin === "BOOKING" ? "Booking" : "Manual"}
            </Badge>
          </div>
          <p className="font-semibold text-foreground">{row.fullName}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Phone className="h-3 w-3" aria-hidden="true" />
            {row.phone}
          </p>
        </div>
      ),
    },
    {
      key: "stay",
      header: "Room & Category",
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-foreground">{row.roomCategoryName}</p>
          <p className="flex items-center gap-1 text-muted-foreground">
            <BedDouble className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {row.assignedRoomNo
              ? `${row.assignedRoomNo}${row.assignedBedLabel ? ` · ${row.assignedBedLabel}` : ""}`
              : "Unassigned"}
          </p>
          <p className="staynest-money font-semibold text-foreground">
            {formatMoney(row.monthlyRent)} / mo
          </p>
        </div>
      ),
    },
    {
      key: "dates",
      header: "Move-in / Out",
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-medium text-foreground">
            In: {formatDateLabel(row.moveInDate)}
          </p>
          <p className="text-muted-foreground">
            {row.actualMoveOutDate
              ? `Moved out: ${formatDateLabel(row.actualMoveOutDate)}`
              : row.expectedMoveOutDate
                ? `Exp. out: ${formatDateLabel(row.expectedMoveOutDate)}`
                : "Open-ended stay"}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status & Booking",
      renderCell: (row) => (
        <div className="space-y-1">
          <StatusBadge status={row.residentStatus} />
          <p className="text-[11px] font-medium text-muted-foreground">
            {row.sourceBookingReference ?? "No linked booking"}
          </p>
        </div>
      ),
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
          onClick={() => void handleOpenResidentDrawer(row)}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            OWNER / {activeProperty?.name ?? "PROPERTY"}
          </p>
          <h1 className="font-heading mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Residents
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Onboard confirmed bookings cleanly, manage active stays and move-out
            notices, and keep resident contact details private to the owner
            workspace.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/bookings">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              View Bookings
            </Link>
          </Button>
          <Button type="button" size="sm" onClick={handleOpenManualAdd}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add resident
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
            Booking status & resident lifecycle remain separate · Mock session state
          </span>
        </div>
      </div>

      {/* Summary KPI Cards */}
      {summary ? (
        <section
          aria-label="Resident summary metrics"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
        >
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Total residents
              </p>
              <p className="font-heading mt-1 text-2xl font-extrabold text-foreground">
                {summary.totalResidents}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                All recorded stays
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Active residents
              </p>
              <p className="font-heading mt-1 text-2xl font-extrabold text-emerald-700">
                {summary.activeCount}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Active & notice period
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Upcoming move-ins
              </p>
              <p className="font-heading mt-1 text-2xl font-extrabold text-primary">
                {summary.upcomingMoveInsCount}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Reserved pre-arrival
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Upcoming move-outs
              </p>
              <p className="font-heading mt-1 text-2xl font-extrabold text-amber-700">
                {summary.upcomingMoveOutsCount}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Notice / within 45 days
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Inactive / moved-out
              </p>
              <p className="font-heading mt-1 text-2xl font-extrabold text-foreground">
                {summary.inactiveOrMovedOutCount}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Historical & closed records
              </p>
            </CardContent>
          </Card>
        </section>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Onboarding Alert Banner when eligible bookings exist */}
      {eligibleBookings.length > 0 && activeTab === "residents" && (
        <div className="flex flex-col gap-3 rounded-[18px] border border-primary/25 bg-[#EEECFF]/65 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs">
            <UserCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div>
              <p className="font-bold text-[#282277]">
                {eligibleBookings.length}{" "}
                {eligibleBookings.length === 1
                  ? "confirmed booking is"
                  : "confirmed bookings are"}{" "}
                ready for resident onboarding
              </p>
              <p className="mt-0.5 text-[#5B6074]">
                Confirmed bookings remain Reserved until guest check-in activates
                the stay.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="primary"
            onClick={() => setActiveTab("onboarding")}
          >
            Review onboarding queue ({eligibleBookings.length})
          </Button>
        </div>
      )}

      {(moveOutRequestsData?.pendingCount ?? 0) > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-amber-300 bg-amber-50/75 px-4 py-3 text-xs">
          <div className="flex items-start gap-2.5">
            <CalendarClock
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[#191B32]">
                {moveOutRequestsData?.pendingCount} resident move-out notice{" "}
                {moveOutRequestsData?.pendingCount === 1
                  ? "request awaits"
                  : "requests await"}{" "}
                Owner review
              </p>
              <p className="mt-0.5 text-[#5B6074]">
                Approving updates notice status only — occupied beds stay protected until check-out completion.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setActiveTab("move-out-requests")}
          >
            Review move-out requests ({moveOutRequestsData?.pendingCount})
          </Button>
        </div>
      )}

      {(checkoutsData ? checkoutsData.awaitingCount + checkoutsData.inProgressCount : 0) > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-primary/25 bg-[#EEECFF]/60 px-4 py-3 text-xs">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[#191B32]">
                {(checkoutsData?.awaitingCount ?? 0) + (checkoutsData?.inProgressCount ?? 0)}{" "}
                approved move-out{(checkoutsData?.awaitingCount ?? 0) + (checkoutsData?.inProgressCount ?? 0) === 1 ? " is" : "s are"} queued in Move-Out &amp; Checkout
              </p>
              <p className="mt-0.5 text-[#5B6074]">
                Complete inspection checks and financial review to mark MOVED_OUT and release occupied beds cleanly.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="primary"
            onClick={() => setActiveTab("checkout")}
          >
            Open checkout queue ({(checkoutsData?.awaitingCount ?? 0) + (checkoutsData?.inProgressCount ?? 0)})
          </Button>
        </div>
      )}

      {(renewalsData?.pendingCount ?? 0) > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-primary/25 bg-[#EEECFF]/60 px-4 py-3 text-xs">
          <div className="flex items-start gap-2.5">
            <CalendarClock
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[#191B32]">
                {renewalsData?.pendingCount} resident stay extension{" "}
                {renewalsData?.pendingCount === 1
                  ? "request awaits"
                  : "requests await"}{" "}
                Owner review
              </p>
              <p className="mt-0.5 text-[#5B6074]">
                Verify bed availability and estimated rent before extending active bookings cleanly.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setActiveTab("renewals")}
          >
            Review renewals ({renewalsData?.pendingCount})
          </Button>
        </div>
      )}

      {/* Main Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) =>
          setActiveTab(
            v as
              | "residents"
              | "onboarding"
              | "check-in"
              | "renewals"
              | "move-out-requests"
              | "checkout",
          )
        }
      >
        <TabsList className="flex flex-wrap">
          <TabsTrigger value="residents">
            Residents directory ({pagination?.totalItems ?? summary?.totalResidents ?? 0})
          </TabsTrigger>
          <TabsTrigger value="onboarding">
            Onboarding queue ({eligibleBookings.length})
          </TabsTrigger>
          <TabsTrigger value="check-in">
            Onboarding &amp; Check-In (
            {(onboardingCheckInData?.awaitingCount ?? 0) +
              (onboardingCheckInData?.documentsPendingCount ?? 0) +
              (onboardingCheckInData?.paymentReviewCount ?? 0) +
              (onboardingCheckInData?.readyForCheckInCount ?? 0)}
            )
          </TabsTrigger>
          <TabsTrigger value="renewals">
            Renewals &amp; Extensions ({renewalsData?.pendingCount ?? 0})
          </TabsTrigger>
          <TabsTrigger value="move-out-requests">
            Move-out requests ({moveOutRequestsData?.pendingCount ?? 0})
          </TabsTrigger>
          <TabsTrigger value="checkout">
            Move-Out &amp; Checkout (
            {(checkoutsData?.awaitingCount ?? 0) +
              (checkoutsData?.inProgressCount ?? 0)}
            )
          </TabsTrigger>
        </TabsList>

        <TabsContent value="residents" className="mt-4 space-y-4">
          {/* Search & Filters */}
          <Card>
            <CardContent className="space-y-3 p-4">
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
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
                    placeholder="Name, RES ref, mobile, BK ref, room..."
                    aria-label="Search residents"
                    className="pl-9"
                  />
                </div>

                <Select
                  value={statusFilter}
                  onValueChange={(v) => {
                    setStatusFilter(v as OwnerResidentStatus | "ALL");
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label="Filter by resident status">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All resident statuses</SelectItem>
                    <SelectItem value="RESERVED">Reserved</SelectItem>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="NOTICE_PERIOD">Notice period</SelectItem>
                    <SelectItem value="MOVED_OUT">Moved out</SelectItem>
                    <SelectItem value="CANCELLED">Cancelled</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={roomCategoryFilter}
                  onValueChange={(v) => {
                    setRoomCategoryFilter(v);
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label="Filter by room category">
                    <SelectValue placeholder="All room categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All room categories</SelectItem>
                    {roomCategories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={sortOption}
                  onValueChange={(v) => {
                    setSortOption(v as OwnerResidentSortOption);
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label="Sort residents">
                    <SelectValue placeholder="Sort residents" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="updated_desc">Recently updated</SelectItem>
                    <SelectItem value="movein_asc">
                      Move-in date: Earliest first
                    </SelectItem>
                    <SelectItem value="movein_desc">
                      Move-in date: Latest first
                    </SelectItem>
                    <SelectItem value="moveout_asc">
                      Expected move-out: Earliest first
                    </SelectItem>
                    <SelectItem value="name_asc">Resident name: A–Z</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Move-in & Move-out date range filters */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label
                    htmlFor="res-filter-in-from"
                    className="mb-1 block text-[11px] font-semibold text-muted-foreground"
                  >
                    Move-in from
                  </label>
                  <Input
                    id="res-filter-in-from"
                    type="date"
                    value={moveInFrom}
                    onChange={(e) => {
                      setMoveInFrom(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
                <div>
                  <label
                    htmlFor="res-filter-in-to"
                    className="mb-1 block text-[11px] font-semibold text-muted-foreground"
                  >
                    Move-in to
                  </label>
                  <Input
                    id="res-filter-in-to"
                    type="date"
                    value={moveInTo}
                    onChange={(e) => {
                      setMoveInTo(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
                <div>
                  <label
                    htmlFor="res-filter-out-from"
                    className="mb-1 block text-[11px] font-semibold text-muted-foreground"
                  >
                    Exp. move-out from
                  </label>
                  <Input
                    id="res-filter-out-from"
                    type="date"
                    value={moveOutFrom}
                    onChange={(e) => {
                      setMoveOutFrom(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
                <div>
                  <label
                    htmlFor="res-filter-out-to"
                    className="mb-1 block text-[11px] font-semibold text-muted-foreground"
                  >
                    Exp. move-out to
                  </label>
                  <Input
                    id="res-filter-out-to"
                    type="date"
                    value={moveOutTo}
                    onChange={(e) => {
                      setMoveOutTo(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
                <div className="flex items-end">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={!hasActiveFilters && sortOption === "updated_desc"}
                    onClick={handleResetFilters}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset filters
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {errorMessage ? (
            <ErrorState
              title="Unable to load residents"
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
                  No residents match these filters
                </h2>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                  Adjust your search query, status, category, or date range
                  filters, or add a manual resident for {activeProperty?.name}.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                  {hasActiveFilters && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleResetFilters}
                    >
                      Reset filters
                    </Button>
                  )}
                  <Button type="button" onClick={handleOpenManualAdd}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add manual resident
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block">
                <DataTable
                  columns={columns}
                  data={items}
                  getRowKey={(row) => row.id}
                />
              </div>

              {/* Mobile Cards */}
              <div className="grid gap-3 md:hidden">
                {items.map((row) => (
                  <Card key={row.id}>
                    <CardContent className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-primary">
                              {row.residentReference}
                            </span>
                            <Badge
                              variant={row.origin === "BOOKING" ? "lilac" : "neutral"}
                              className="px-1.5 py-0 text-[10px]"
                            >
                              {row.origin === "BOOKING" ? "Booking" : "Manual"}
                            </Badge>
                          </div>
                          <h3 className="font-heading mt-1 text-base font-bold text-foreground">
                            {row.fullName}
                          </h3>
                          <p className="text-xs text-muted-foreground">{row.phone}</p>
                        </div>
                        <StatusBadge status={row.residentStatus} />
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-[12px] bg-muted/40 p-2.5 text-xs">
                        <div>
                          <p className="text-muted-foreground">Room & Bed</p>
                          <p className="font-semibold text-foreground">
                            {row.assignedRoomNo
                              ? `${row.assignedRoomNo}${row.assignedBedLabel ? ` · ${row.assignedBedLabel}` : ""}`
                              : "Unassigned"}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Category</p>
                          <p className="truncate font-semibold text-foreground">
                            {row.roomCategoryName}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Move-in</p>
                          <p className="font-semibold text-foreground">
                            {formatDateLabel(row.moveInDate)}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Booking ref</p>
                          <p className="font-semibold text-foreground">
                            {row.sourceBookingReference ?? "Manual entry"}
                          </p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => void handleOpenResidentDrawer(row)}
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        View resident details
                      </Button>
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

        {/* Eligible Confirmed Bookings Onboarding Queue */}
        <TabsContent value="onboarding" className="mt-4 space-y-4">
          {eligibleBookings.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <CheckCircle2
                  className="h-8 w-8 text-emerald-600"
                  aria-hidden="true"
                />
                <h2 className="font-heading mt-3 text-lg font-bold text-foreground">
                  All confirmed bookings are onboarded
                </h2>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                  Any new booking confirmed or checked in for {activeProperty?.name}{" "}
                  will automatically appear here for 1-click resident onboarding.
                </p>
                <Button asChild variant="outline" className="mt-4">
                  <Link href="/admin/bookings">Go to Bookings workspace</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {eligibleBookings.map((booking) => (
                <Card key={booking.id}>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-primary">
                          {booking.bookingReference}
                        </span>
                        <h3 className="font-heading mt-0.5 text-base font-bold text-foreground">
                          {booking.guestName}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {booking.guestPhone}
                        </p>
                      </div>
                      <StatusBadge status={booking.bookingStatus} />
                    </div>

                    <dl className="grid grid-cols-2 gap-2 rounded-[12px] bg-muted/40 p-3 text-xs">
                      <div>
                        <dt className="text-muted-foreground">Category</dt>
                        <dd className="font-semibold text-foreground">
                          {booking.roomCategoryName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Assigned Room/Bed</dt>
                        <dd className="font-semibold text-foreground">
                          {booking.assignedRoomNo
                            ? `${booking.assignedRoomNo}${booking.assignedBedLabel ? ` · ${booking.assignedBedLabel}` : ""}`
                            : "Pending assignment"}
                        </dd>
                      </div>
                      <div>
                        <dt className="flex items-center gap-1 text-muted-foreground">
                          <CalendarDays className="h-3 w-3" aria-hidden="true" />
                          Move-in
                        </dt>
                        <dd className="font-semibold text-foreground">
                          {formatDateLabel(booking.moveInDate)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Monthly rent</dt>
                        <dd className="staynest-money font-semibold text-foreground">
                          {formatMoney(booking.pricing.monthlyRent)} / mo
                        </dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                        Creates{" "}
                        {booking.bookingStatus === "CHECKED_IN"
                          ? "Active"
                          : "Reserved"}{" "}
                        resident
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleOpenOnboarding(booking)}
                      >
                        <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        Onboard resident
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="check-in" className="mt-4">
          <OwnerOnboardingCheckInTab
            propertyId={propertyId}
            data={onboardingCheckInData}
            statusFilter={onboardingCheckInStatusFilter}
            searchText={onboardingCheckInSearchText}
            onStatusFilterChange={setOnboardingCheckInStatusFilter}
            onSearchTextChange={setOnboardingCheckInSearchText}
            onUpdated={() => setRefreshToken((n) => n + 1)}
          />
        </TabsContent>

        <TabsContent value="renewals" className="mt-4">
          <OwnerRenewalsTab
            propertyId={propertyId}
            data={renewalsData}
            statusFilter={renewalStatusFilter}
            searchText={renewalSearchText}
            onStatusFilterChange={setRenewalStatusFilter}
            onSearchTextChange={setRenewalSearchText}
            onUpdated={() => setRefreshToken((n) => n + 1)}
          />
        </TabsContent>

        <TabsContent value="move-out-requests" className="mt-4">
          <OwnerMoveOutRequestsTab
            propertyId={propertyId}
            data={moveOutRequestsData}
            statusFilter={moveOutStatusFilter}
            searchText={moveOutSearchText}
            onStatusFilterChange={setMoveOutStatusFilter}
            onSearchTextChange={setMoveOutSearchText}
            onReviewed={() => setRefreshToken((n) => n + 1)}
          />
        </TabsContent>

        <TabsContent value="checkout" className="mt-4">
          <OwnerCheckoutTab
            propertyId={propertyId}
            data={checkoutsData}
            residentsInNoticeCount={
              summary?.upcomingMoveOutsCount ?? 0
            }
            statusFilter={checkoutStatusFilter}
            searchText={checkoutSearchText}
            onStatusFilterChange={setCheckoutStatusFilter}
            onSearchTextChange={setCheckoutSearchText}
            onUpdated={() => setRefreshToken((n) => n + 1)}
          />
        </TabsContent>
      </Tabs>

      <ResidentFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        propertyId={propertyId}
        propertyName={activeProperty?.name ?? "StayNest Property"}
        roomCategories={roomCategories}
        onboardingBooking={onboardingBooking}
        editingResident={editingResident}
        onSaved={handleSavedResident}
      />

      <ResidentDetailsDrawer
        resident={selectedResident}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onEdit={handleOpenEdit}
        onUpdated={handleDrawerUpdated}
      />
    </div>
  );
}
