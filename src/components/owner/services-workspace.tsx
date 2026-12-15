"use client";

import * as React from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Flame,
  Inbox,
  PauseCircle,
  Plus,
  RotateCcw,
  Search,
  Wrench,
} from "lucide-react";
import { useOwnerContext } from "@/app/(owner)/admin/owner-context";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { useToast } from "@/components/feedback/toast";
import { ServiceRequestDetailsDrawer } from "@/components/owner/service-request-details-drawer";
import { ServiceRequestFormDialog } from "@/components/owner/service-request-form-dialog";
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
import { formatDateLabel } from "@/lib/utils/format";
import {
  SERVICE_REQUEST_PRIORITIES,
  serviceRequestService,
  type OwnerServiceRequestDto,
  type OwnerServiceRequestListResultDto,
  type OwnerServiceRequestSortOption,
  type ServiceRequestPriority,
  type ServiceRequestStatus,
} from "@/modules/services";
import type { PaginationMeta } from "@/types/common";

const DEFAULT_PAGE_SIZE = 4;

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  pageSize: DEFAULT_PAGE_SIZE,
  totalItems: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

export function ServicesWorkspace() {
  const { selectedPropertyId } = useOwnerContext();
  return <ServicesWorkspaceContent key={selectedPropertyId} />;
}

function ServicesWorkspaceContent() {
  const { selectedPropertyId, properties } = useOwnerContext();
  const { notify } = useToast();

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<
    ServiceRequestStatus | "ALL"
  >("ALL");
  const [priorityFilter, setPriorityFilter] = React.useState<
    ServiceRequestPriority | "ALL"
  >("ALL");
  const [categoryFilter, setCategoryFilter] = React.useState("ALL");
  const [staffFilter, setStaffFilter] = React.useState("ALL");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [sort, setSort] =
    React.useState<OwnerServiceRequestSortOption>("reported_desc");
  const [page, setPage] = React.useState(1);

  const [data, setData] =
    React.useState<OwnerServiceRequestListResultDto | null>(null);
  const [pagination, setPagination] =
    React.useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [reloadToken, setReloadToken] = React.useState(0);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [activeRequest, setActiveRequest] =
    React.useState<OwnerServiceRequestDto | null>(null);

  const activeProperty =
    properties.find((p) => p.id === selectedPropertyId) ?? properties[0];

  React.useEffect(() => {
    let cancelled = false;

    async function loadRequests() {
      setIsLoading(true);
      setLoadError(null);
      try {
        const res = await serviceRequestService.listOwnerServiceRequests({
          propertyId: selectedPropertyId,
          search: search.trim() || undefined,
          status: statusFilter,
          priority: priorityFilter,
          categoryCode: categoryFilter,
          assignedStaffId: staffFilter,
          reportedDateFrom: dateFrom || undefined,
          reportedDateTo: dateTo || undefined,
          sort,
          page,
          pageSize: DEFAULT_PAGE_SIZE,
        });

        if (cancelled) return;

        if (!res.success) {
          setLoadError(res.error.message);
          return;
        }

        if (res.data) {
          setData(res.data);
          setPagination(res.meta.pagination ?? DEFAULT_PAGINATION);
        }
      } catch {
        if (!cancelled) {
          setLoadError(
            "Unable to load service requests for this property right now.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadRequests();
    return () => {
      cancelled = true;
    };
  }, [
    selectedPropertyId,
    search,
    statusFilter,
    priorityFilter,
    categoryFilter,
    staffFilter,
    dateFrom,
    dateTo,
    sort,
    page,
    reloadToken,
  ]);

  const hasActiveFilters = Boolean(
    search.trim() ||
      statusFilter !== "ALL" ||
      priorityFilter !== "ALL" ||
      categoryFilter !== "ALL" ||
      staffFilter !== "ALL" ||
      dateFrom ||
      dateTo ||
      sort !== "reported_desc",
  );

  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setPriorityFilter("ALL");
    setCategoryFilter("ALL");
    setStaffFilter("ALL");
    setDateFrom("");
    setDateTo("");
    setSort("reported_desc");
    setPage(1);
  };

  const handleCreated = (created: OwnerServiceRequestDto) => {
    setPage(1);
    setReloadToken((n) => n + 1);
    notify({
      variant: "success",
      title: `Created ${created.requestReference}`,
      description: created.assignedStaffName
        ? `Assigned to ${created.assignedStaffName} (${created.categoryLabel}).`
        : `Logged under New requests (${created.categoryLabel}).`,
    });
  };

  const handleUpdated = (
    updated: OwnerServiceRequestDto,
    actionLabel: string,
  ) => {
    setActiveRequest(updated);
    setReloadToken((n) => n + 1);
    notify({
      variant: "success",
      title: `${updated.requestReference} updated`,
      description: actionLabel,
    });
  };

  const columns: DataTableColumn<OwnerServiceRequestDto>[] = [
    {
      key: "request",
      header: "Request",
      renderCell: (row) => (
        <div className="min-w-[210px] space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-xs font-semibold text-[#4138C2]">
              {row.requestReference}
            </span>
            <Badge variant="lilac" className="text-[10px]">
              {row.categoryLabel}
            </Badge>
            {row.isOverdue ? (
              <Badge variant="danger" className="text-[10px]">
                Overdue
              </Badge>
            ) : null}
          </div>
          <p className="font-semibold text-[#191B32]">{row.title}</p>
        </div>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      renderCell: (row) => (
        <StatusBadge status={`PRIORITY_${row.priority}`} showDot={false} />
      ),
    },
    {
      key: "context",
      header: "Room & Resident",
      renderCell: (row) => (
        <div className="text-xs">
          <p className="font-medium text-[#191B32]">
            {row.roomNo ?? "Common area"}
          </p>
          <p className="text-[#5B6074]">
            {row.residentName
              ? `${row.residentName} (${row.residentReference})`
              : "Property-level"}
          </p>
        </div>
      ),
    },
    {
      key: "staff",
      header: "Assigned Staff",
      renderCell: (row) =>
        row.assignedStaffName ? (
          <div className="text-xs">
            <p className="font-medium text-[#191B32]">
              {row.assignedStaffName}
            </p>
            <p className="text-[#5B6074]">
              {row.assignedStaffRoleLabel ?? row.assignedStaffReference}
            </p>
          </div>
        ) : (
          <span className="text-xs italic text-[#5B6074]">Unassigned</span>
        ),
    },
    {
      key: "dates",
      header: "Reported & SLA",
      renderCell: (row) => (
        <div className="text-xs">
          <p className="font-medium text-[#191B32]">
            {formatDateLabel(row.reportedDate)}
          </p>
          <p className={row.isOverdue ? "font-medium text-rose-700" : "text-[#5B6074]"}>
            {row.targetResolutionDate
              ? `Target ${formatDateLabel(row.targetResolutionDate)}`
              : "No target date"}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (row) => (
        <StatusBadge
          status={row.status === "NEW" ? "NEW_REQUEST" : row.status}
        />
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      renderCell: (row) => (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setActiveRequest(row)}
          aria-label={`View ${row.requestReference}`}
        >
          <Eye className="mr-1.5 h-3.5 w-3.5" />
          View
        </Button>
      ),
    },
  ];

  const summary = data?.summary;
  const items = data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E4E3EA] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-[#191B32]">
              Service Requests &amp; Maintenance
            </h1>
            {activeProperty ? (
              <Badge variant="lilac">
                <Building2 className="mr-1 h-3 w-3" />
                {activeProperty.name} ({activeProperty.code})
              </Badge>
            ) : null}
          </div>
          <p className="text-sm text-[#5B6074]">
            Log maintenance tickets, assign eligible active staff, track progress notes, and resolve issues scoped to {activeProperty?.name ?? "the selected property"}.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setCreateOpen(true)}
          disabled={isLoading && !data}
          className="shrink-0"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          New Service Request
        </Button>
      </div>

      {/* KPI Strip */}
      {isLoading && !summary ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
          {Array.from({ length: 7 }).map((_, idx) => (
            <CardSkeleton key={idx} />
          ))}
        </div>
      ) : summary ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
          <Card className="border-[#E4E3EA]">
            <CardHeader className="pb-1.5 pt-3.5">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                Total requests
                <ClipboardList className="h-3.5 w-3.5 text-[#4138C2]" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3.5">
              <p className="font-heading text-2xl font-bold text-[#191B32]">
                {summary.totalRequests}
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#E4E3EA]">
            <CardHeader className="pb-1.5 pt-3.5">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                New
                <Clock className="h-3.5 w-3.5 text-sky-600" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3.5">
              <p className="font-heading text-2xl font-bold text-[#191B32]">
                {summary.newCount}
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#E4E3EA]">
            <CardHeader className="pb-1.5 pt-3.5">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                In progress
                <Wrench className="h-3.5 w-3.5 text-amber-600" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3.5">
              <p className="font-heading text-2xl font-bold text-[#191B32]">
                {summary.inProgressCount}
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#E4E3EA]">
            <CardHeader className="pb-1.5 pt-3.5">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                On hold
                <PauseCircle className="h-3.5 w-3.5 text-slate-600" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3.5">
              <p className="font-heading text-2xl font-bold text-[#191B32]">
                {summary.onHoldCount}
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#E4E3EA]">
            <CardHeader className="pb-1.5 pt-3.5">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                Resolved
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3.5">
              <p className="font-heading text-2xl font-bold text-[#191B32]">
                {summary.resolvedCount}
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#E4E3EA]">
            <CardHeader className="pb-1.5 pt-3.5">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                High / Urgent
                <Flame className="h-3.5 w-3.5 text-orange-600" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3.5">
              <p className="font-heading text-2xl font-bold text-[#191B32]">
                {summary.highUrgentCount}
              </p>
            </CardContent>
          </Card>

          <Card
            className={
              summary.overdueCount > 0
                ? "border-rose-200 bg-rose-50/40"
                : "border-[#E4E3EA]"
            }
          >
            <CardHeader className="pb-1.5 pt-3.5">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                Overdue
                <AlertTriangle
                  className={
                    summary.overdueCount > 0
                      ? "h-3.5 w-3.5 text-rose-600"
                      : "h-3.5 w-3.5 text-slate-400"
                  }
                />
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3.5">
              <p
                className={
                  summary.overdueCount > 0
                    ? "font-heading text-2xl font-bold text-rose-700"
                    : "font-heading text-2xl font-bold text-[#191B32]"
                }
              >
                {summary.overdueCount}
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Filter Toolbar */}
      <Card className="border-[#E4E3EA]">
        <CardContent className="space-y-3 pt-5">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="relative md:col-span-2 lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6074]" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search SR ref, title, room, resident, or staff..."
                aria-label="Search service requests"
                className="pl-9"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val as ServiceRequestStatus | "ALL");
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by status">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                <SelectItem value="NEW">New</SelectItem>
                <SelectItem value="ASSIGNED">Assigned</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="ON_HOLD">On Hold</SelectItem>
                <SelectItem value="RESOLVED">Resolved</SelectItem>
                <SelectItem value="CLOSED">Closed</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={priorityFilter}
              onValueChange={(val) => {
                setPriorityFilter(val as ServiceRequestPriority | "ALL");
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by priority">
                <SelectValue placeholder="All priorities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All priorities</SelectItem>
                {SERVICE_REQUEST_PRIORITIES.map((p) => (
                  <SelectItem key={p.code} value={p.code}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
            <Select
              value={categoryFilter}
              onValueChange={(val) => {
                setCategoryFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by category">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All categories</SelectItem>
                {(data?.categoryOptions ?? []).map((cat) => (
                  <SelectItem key={cat.code} value={cat.code}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={staffFilter}
              onValueChange={(val) => {
                setStaffFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by assigned staff">
                <SelectValue placeholder="All staff" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All staff</SelectItem>
                <SelectItem value="UNASSIGNED">Unassigned only</SelectItem>
                {(data?.filterStaffOptions ?? []).map((stf) => (
                  <SelectItem key={stf.id} value={stf.id}>
                    {stf.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              aria-label="Reported from date"
              title="Reported from date"
            />

            <Input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              aria-label="Reported to date"
              title="Reported to date"
            />

            <div className="flex items-center gap-2">
              <Select
                value={sort}
                onValueChange={(val) => {
                  setSort(val as OwnerServiceRequestSortOption);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Sort requests">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="reported_desc">
                    Reported (Newest)
                  </SelectItem>
                  <SelectItem value="reported_asc">
                    Reported (Oldest)
                  </SelectItem>
                  <SelectItem value="priority_desc">
                    Highest Priority
                  </SelectItem>
                  <SelectItem value="target_asc">
                    Earliest Target Date
                  </SelectItem>
                  <SelectItem value="updated_desc">
                    Recently Updated
                  </SelectItem>
                </SelectContent>
              </Select>

              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  title="Reset all filters"
                  aria-label="Reset filters"
                  className="shrink-0"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content / Table / Cards */}
      {loadError ? (
        <ErrorState
          title="Could not load service requests"
          message={loadError}
          onRetry={() => setReloadToken((n) => n + 1)}
        />
      ) : isLoading && !data ? (
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : items.length === 0 ? (
        <Card className="border-[#E4E3EA]">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEECFF] text-[#4138C2]">
              <Inbox className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-heading text-base font-semibold text-[#191B32]">
              No matching service requests
            </h2>
            <p className="mt-1 max-w-md text-sm text-[#5B6074]">
              {hasActiveFilters
                ? "Try adjusting your search keywords, date range, or status filters."
                : `No service requests have been logged for ${activeProperty?.name ?? "this property"} yet.`}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetFilters}
                >
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                  Reset Filters
                </Button>
              ) : null}
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <Plus className="mr-1.5 h-4 w-4" />
                New Service Request
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Desktop Table */}
          <div className="hidden lg:block">
            <DataTable
              columns={columns}
              data={items}
              getRowKey={(row) => row.id}
            />
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:hidden">
            {items.map((row) => (
              <Card key={row.id} className="border-[#E4E3EA]">
                <CardContent className="space-y-3 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#4138C2]">
                      {row.requestReference}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        status={`PRIORITY_${row.priority}`}
                        showDot={false}
                      />
                      <StatusBadge
                        status={
                          row.status === "NEW" ? "NEW_REQUEST" : row.status
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <h3 className="font-heading text-base font-semibold text-[#191B32]">
                      {row.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge variant="lilac" className="text-[10px]">
                        {row.categoryLabel}
                      </Badge>
                      {row.isOverdue ? (
                        <Badge variant="danger" className="text-[10px]">
                          Overdue
                        </Badge>
                      ) : null}
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-2 rounded-xl bg-[#F7F6F2] p-3 text-xs">
                    <div>
                      <dt className="text-[#5B6074]">Room</dt>
                      <dd className="font-medium text-[#191B32]">
                        {row.roomNo ?? "Common area"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#5B6074]">Resident</dt>
                      <dd className="font-medium text-[#191B32]">
                        {row.residentName ?? "Property-level"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#5B6074]">Assigned</dt>
                      <dd className="font-medium text-[#191B32]">
                        {row.assignedStaffName ?? "Unassigned"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#5B6074]">Target Date</dt>
                      <dd
                        className={
                          row.isOverdue
                            ? "font-medium text-rose-700"
                            : "font-medium text-[#191B32]"
                        }
                      >
                        {row.targetResolutionDate
                          ? formatDateLabel(row.targetResolutionDate)
                          : "Not set"}
                      </dd>
                    </div>
                  </dl>

                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setActiveRequest(row)}
                  >
                    <Eye className="mr-1.5 h-3.5 w-3.5" />
                    Inspect & Manage Request
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <Pagination meta={pagination} onPageChange={setPage} />
        </div>
      )}

      {/* Create Dialog */}
      <ServiceRequestFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        propertyId={selectedPropertyId}
        propertyName={activeProperty?.name ?? "Selected Property"}
        categoryOptions={data?.categoryOptions ?? []}
        residentOptions={data?.residentOptions ?? []}
        roomOptions={data?.roomOptions ?? []}
        eligibleStaffOptions={data?.eligibleStaffOptions ?? []}
        onCreated={handleCreated}
      />

      {/* Details & Lifecycle Drawer */}
      <ServiceRequestDetailsDrawer
        request={activeRequest}
        open={Boolean(activeRequest)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setActiveRequest(null);
        }}
        eligibleStaffOptions={data?.eligibleStaffOptions ?? []}
        onUpdated={handleUpdated}
      />
    </div>
  );
}
