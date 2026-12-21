"use client";

import * as React from "react";
import {
  Building2,
  CalendarDays,
  Edit3,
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
import { StaffDetailsDrawer } from "@/components/owner/staff-details-drawer";
import { StaffFormDialog } from "@/components/owner/staff-form-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
import { Pagination } from "@/components/tables/pagination";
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
import { formatDateLabel } from "@/lib/utils/format";
import {
  staffService,
  type OwnerStaffListResultDto,
  type OwnerStaffMemberDto,
  type OwnerStaffRoleCode,
  type OwnerStaffSortOption,
  type OwnerStaffStatus,
} from "@/modules/staff";
import type { PaginationMeta } from "@/types/common";

const DEFAULT_PAGE_SIZE = 4;

export function StaffWorkspace() {
  const { selectedPropertyId, properties } = useOwnerContext();
  const { notify } = useToast();

  const [searchText, setSearchText] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<
    OwnerStaffStatus | "ALL"
  >("ALL");
  const [roleFilter, setRoleFilter] = React.useState<OwnerStaffRoleCode | "ALL">(
    "ALL",
  );
  const [sortOption, setSortOption] =
    React.useState<OwnerStaffSortOption>("name_asc");
  const [page, setPage] = React.useState(1);

  const [staffData, setStaffData] = React.useState<OwnerStaffListResultDto | null>(
    null,
  );
  const [pagination, setPagination] = React.useState<PaginationMeta | undefined>(
    undefined,
  );
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [refreshToken, setRefreshToken] = React.useState(0);
  const [loadedQueryKey, setLoadedQueryKey] = React.useState("");

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingStaff, setEditingStaff] =
    React.useState<OwnerStaffMemberDto | null>(null);
  const [selectedStaff, setSelectedStaff] =
    React.useState<OwnerStaffMemberDto | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const activeProperty =
    properties.find((p) => p.id === selectedPropertyId) ?? properties[0];
  const propertyId = activeProperty?.id ?? "";

  const currentQueryKey = `${propertyId}|${searchText}|${statusFilter}|${roleFilter}|${sortOption}|${page}|${refreshToken}`;
  const isLoading = loadedQueryKey !== currentQueryKey;

  React.useEffect(() => {
    if (!propertyId) return;
    let active = true;

    staffService
      .listOwnerStaff({
        propertyId,
        search: searchText || undefined,
        employmentStatus: statusFilter,
        roleCode: roleFilter,
        sort: sortOption,
        page,
        pageSize: DEFAULT_PAGE_SIZE,
      })
      .then((res) => {
        if (!active) return;
        setRequestId(res.requestId);
        if (!res.success) {
          setErrorMessage(
            res.error?.message ?? "Unable to load staff for this property.",
          );
          setLoadedQueryKey(currentQueryKey);
          return;
        }
        if (!res.data) {
          setErrorMessage("Unable to load staff for this property.");
          setLoadedQueryKey(currentQueryKey);
          return;
        }

        setErrorMessage(null);
        setStaffData(res.data);
        setPagination(res.meta?.pagination as PaginationMeta | undefined);
        setLoadedQueryKey(currentQueryKey);

        setSelectedStaff((prev) => {
          if (!prev) return null;
          return res.data!.items.find((s) => s.id === prev.id) ?? null;
        });
      });

    return () => {
      active = false;
    };
  }, [
    propertyId,
    searchText,
    statusFilter,
    roleFilter,
    sortOption,
    page,
    refreshToken,
    currentQueryKey,
  ]);

  const handleResetFilters = () => {
    setSearchText("");
    setStatusFilter("ALL");
    setRoleFilter("ALL");
    setSortOption("name_asc");
    setPage(1);
  };

  const hasActiveFilters =
    searchText.trim() !== "" ||
    statusFilter !== "ALL" ||
    roleFilter !== "ALL";

  const handleOpenAdd = () => {
    setEditingStaff(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (member: OwnerStaffMemberDto) => {
    setEditingStaff(member);
    setFormOpen(true);
  };

  const handleOpenDrawer = async (member: OwnerStaffMemberDto) => {
    setSelectedStaff(member);
    setDrawerOpen(true);
    const fresh = await staffService.getOwnerStaffById(propertyId, member.id);
    if (fresh.success && fresh.data) {
      setSelectedStaff(fresh.data);
    }
  };

  const handleSaved = (
    saved: OwnerStaffMemberDto,
    mode: "create" | "edit",
  ) => {
    setFormOpen(false);
    setEditingStaff(null);
    if (saved.propertyId === propertyId) {
      setSelectedStaff(saved);
      setDrawerOpen(true);
    } else {
      setDrawerOpen(false);
      setSelectedStaff(null);
    }
    setPage(1);
    setRefreshToken((n) => n + 1);
    notify({
      variant: "success",
      title:
        mode === "edit"
          ? `Updated ${saved.staffReference}`
          : `Added ${saved.staffReference}`,
      description:
        saved.propertyId === propertyId
          ? `${saved.fullName} (${saved.roleLabel}) saved cleanly.`
          : `${saved.fullName} is assigned to ${saved.propertyName}. Switch properties in the header to view them.`,
    });
  };

  const handleDrawerUpdated = (
    updated: OwnerStaffMemberDto,
    actionLabel: string,
  ) => {
    setSelectedStaff(updated);
    setRefreshToken((n) => n + 1);
    notify({
      variant: "success",
      title: `${updated.staffReference} · ${actionLabel}`,
      description: `${updated.fullName} is now ${
        updated.employmentStatus === "ON_LEAVE"
          ? "On leave"
          : updated.employmentStatus === "INACTIVE"
            ? "Inactive"
            : "Active"
      }.`,
    });
  };

  const summary = staffData?.summary;
  const items = staffData?.items ?? [];
  const roleOptions = staffData?.roleOptions ?? [];

  const columns: DataTableColumn<OwnerStaffMemberDto>[] = [
    {
      key: "staff",
      header: "Staff Member",
      renderCell: (row) => (
        <div className="space-y-0.5">
          <span className="font-mono text-xs font-bold text-primary">
            {row.staffReference}
          </span>
          <p className="font-semibold text-foreground">{row.fullName}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Phone className="h-3 w-3" aria-hidden="true" />
            {row.phone}
          </p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role & Job Title",
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-foreground">{row.roleLabel}</p>
          <p className="text-muted-foreground">{row.jobTitle}</p>
        </div>
      ),
    },
    {
      key: "property",
      header: "Assigned Property",
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-medium text-foreground">{row.propertyName}</p>
          <p className="text-muted-foreground">{row.propertyCode}</p>
        </div>
      ),
    },
    {
      key: "joining",
      header: "Joining Date",
      renderCell: (row) => (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
          <CalendarDays className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          {formatDateLabel(row.joiningDate)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (row) => <StatusBadge status={row.employmentStatus} />,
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

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            OWNER / {activeProperty?.name ?? "PROPERTY"}
          </p>
          <h1 className="font-heading mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Staff Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage internal property staff assignments, roles, joining dates,
            and employment availability across your StayNest properties.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <Button type="button" onClick={handleOpenAdd}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add staff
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
            Single-property staff assignment · Employment records kept separate
            from login accounts
          </span>
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      {summary ? (
        <section
          aria-label="Staff summary metrics"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Total Staff
              </p>
              <p className="font-heading mt-1 text-2xl font-extrabold text-foreground">
                {summary.totalStaff}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Assigned to property
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Active Staff
              </p>
              <p className="font-heading mt-1 text-2xl font-extrabold text-emerald-700">
                {summary.activeCount}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Available for shifts
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                On Leave
              </p>
              <p className="font-heading mt-1 text-2xl font-extrabold text-amber-700">
                {summary.onLeaveCount}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Temporary leave status
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Inactive Staff
              </p>
              <p className="font-heading mt-1 text-2xl font-extrabold text-foreground">
                {summary.inactiveCount}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Archived employment records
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

      {/* Search & Filter Controls */}
      <Card>
        <CardContent className="grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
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
              placeholder="Search name, STF ref, or mobile..."
              aria-label="Search staff directory"
              className="pl-9"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v as OwnerStaffStatus | "ALL");
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by employment status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="ON_LEAVE">On leave</SelectItem>
              <SelectItem value="INACTIVE">Inactive</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={roleFilter}
            onValueChange={(v) => {
              setRoleFilter(v as OwnerStaffRoleCode | "ALL");
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by staff role">
              <SelectValue placeholder="All roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All roles</SelectItem>
              {roleOptions.map((role) => (
                <SelectItem key={role.code} value={role.code}>
                  {role.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex gap-2 md:col-span-2 lg:col-span-2">
            <Select
              value={sortOption}
              onValueChange={(v) => {
                setSortOption(v as OwnerStaffSortOption);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Sort staff directory">
                <SelectValue placeholder="Sort staff" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name_asc">Name: A–Z</SelectItem>
                <SelectItem value="name_desc">Name: Z–A</SelectItem>
                <SelectItem value="joining_desc">
                  Joining date: Newest
                </SelectItem>
                <SelectItem value="joining_asc">
                  Joining date: Oldest
                </SelectItem>
                <SelectItem value="updated_desc">Recently updated</SelectItem>
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="outline"
              aria-label="Reset filters"
              disabled={!hasActiveFilters && sortOption === "name_asc"}
              onClick={handleResetFilters}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span className="hidden xl:inline">Reset</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Listing / Empty / Error / Loading */}
      {errorMessage ? (
        <ErrorState
          title="Unable to load staff directory"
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
              No staff members match these filters
            </h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Adjust your search, role, or status filter, or add a new staff
              member for {activeProperty?.name}.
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
              <Button type="button" onClick={handleOpenAdd}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add staff
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="hidden md:block">
            <DataTable
              columns={columns}
              data={items}
              getRowKey={(row) => row.id}
            />
          </div>

          <div className="grid gap-3 md:hidden">
            {items.map((row) => (
              <Card key={row.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-primary">
                        {row.staffReference}
                      </span>
                      <h3 className="font-heading mt-0.5 text-base font-bold text-foreground">
                        {row.fullName}
                      </h3>
                      <p className="text-xs text-muted-foreground">{row.phone}</p>
                    </div>
                    <StatusBadge status={row.employmentStatus} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-[12px] bg-muted/40 p-2.5 text-xs">
                    <div>
                      <p className="text-muted-foreground">Role</p>
                      <p className="font-semibold text-foreground">
                        {row.roleLabel}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Job title</p>
                      <p className="truncate font-semibold text-foreground">
                        {row.jobTitle}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Property</p>
                      <p className="truncate font-semibold text-foreground">
                        {row.propertyName}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Joined</p>
                      <p className="font-semibold text-foreground">
                        {formatDateLabel(row.joiningDate)}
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

      <StaffFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        activePropertyId={propertyId}
        properties={properties}
        roleOptions={roleOptions}
        editingStaff={editingStaff}
        onSaved={handleSaved}
      />

      <StaffDetailsDrawer
        staff={selectedStaff}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onEdit={handleOpenEdit}
        onUpdated={handleDrawerUpdated}
      />
    </div>
  );
}
