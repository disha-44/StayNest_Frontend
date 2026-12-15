"use client";

import * as React from "react";
import {
  AlertCircle,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit3,
  Inbox,
  Info,
  Loader2,
  PauseCircle,
  Plus,
  Power,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  Utensils,
} from "lucide-react";
import { useOwnerContext } from "@/app/(owner)/admin/owner-context";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { useToast } from "@/components/feedback/toast";
import { MealAttendanceDialog } from "@/components/owner/meal-attendance-dialog";
import { MealPlanDialog } from "@/components/owner/meal-plan-dialog";
import { MealScheduleDialog } from "@/components/owner/meal-schedule-dialog";
import { MealSubscriptionDialog } from "@/components/owner/meal-subscription-dialog";
import { OwnerMealRequestsTab } from "@/components/owner/resident-request-review-dialogs";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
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
  getAllowedMealSubscriptionTransitions,
  MEAL_DAY_ORDER,
  mealsService,
  type MealPublishStatus,
  type MealSlotCode,
  type MealSubscriptionStatus,
  type OwnerMealAttendanceDto,
  type OwnerMealPlanDto,
  type OwnerMealScheduleEntryDto,
  type OwnerMealSubscriptionDto,
  type OwnerMealsWorkspaceResultDto,
  type OwnerMealRequestListResultDto,
  type OwnerRequestReviewFilterStatus,
} from "@/modules/meals";

export function MealsWorkspace() {
  const { selectedPropertyId } = useOwnerContext();
  return <MealsWorkspaceContent key={selectedPropertyId} />;
}

function MealsWorkspaceContent() {
  const { selectedPropertyId, properties } = useOwnerContext();
  const { notify } = useToast();

  const [activeTab, setActiveTab] = React.useState<
    "schedule" | "plans" | "subscriptions" | "attendance" | "requests"
  >("schedule");
  const [mealReqStatusFilter, setMealReqStatusFilter] =
    React.useState<OwnerRequestReviewFilterStatus>("ALL");
  const [mealReqSearch, setMealReqSearch] = React.useState("");
  const [mealRequestsData, setMealRequestsData] =
    React.useState<OwnerMealRequestListResultDto | null>(null);

  // Schedule filters
  const [scheduleSearch, setScheduleSearch] = React.useState("");
  const [scheduleDate, setScheduleDate] = React.useState("");
  const [scheduleSlot, setScheduleSlot] = React.useState<MealSlotCode | "ALL">(
    "ALL",
  );
  const [scheduleStatus, setScheduleStatus] = React.useState<
    MealPublishStatus | "ALL"
  >("ALL");

  // Subscription filters
  const [subSearch, setSubSearch] = React.useState("");
  const [subStatus, setSubStatus] = React.useState<
    MealSubscriptionStatus | "ALL"
  >("ALL");

  // Attendance filters
  const [attDate, setAttDate] = React.useState("");
  const [attSlot, setAttSlot] = React.useState<MealSlotCode | "ALL">("ALL");

  // Workspace data
  const [data, setData] =
    React.useState<OwnerMealsWorkspaceResultDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [reloadToken, setReloadToken] = React.useState(0);

  // Dialogs & Drawers
  const [scheduleDialogOpen, setScheduleDialogOpen] = React.useState(false);
  const [editingSchedule, setEditingSchedule] =
    React.useState<OwnerMealScheduleEntryDto | null>(null);

  const [planDialogOpen, setPlanDialogOpen] = React.useState(false);
  const [editingPlan, setEditingPlan] =
    React.useState<OwnerMealPlanDto | null>(null);

  const [subDialogOpen, setSubDialogOpen] = React.useState(false);
  const [attendanceDialogOpen, setAttendanceDialogOpen] = React.useState(false);

  const [activeSubscription, setActiveSubscription] =
    React.useState<OwnerMealSubscriptionDto | null>(null);

  // Property meal-service toggle
  const [isTogglingService, setIsTogglingService] = React.useState(false);

  const activeProperty =
    properties.find((p) => p.id === selectedPropertyId) ?? properties[0];

  React.useEffect(() => {
    let cancelled = false;
    async function loadWorkspace() {
      if (!selectedPropertyId) return;
      setIsLoading(true);
      setLoadError(null);
      try {
        const [res, reqRes] = await Promise.all([
          mealsService.getOwnerMealsWorkspace({
            propertyId: selectedPropertyId,
            scheduleSearch: scheduleSearch.trim() || undefined,
            scheduleDate: scheduleDate || undefined,
            scheduleSlot,
            scheduleStatus,
            subscriptionSearch: subSearch.trim() || undefined,
            subscriptionStatus: subStatus,
            attendanceDate: attDate || undefined,
            attendanceSlot: attSlot,
          }),
          mealsService.listOwnerResidentMealRequests(selectedPropertyId, {
            search: mealReqSearch.trim() || undefined,
            status: mealReqStatusFilter,
          }),
        ]);
        if (cancelled) return;
        if (reqRes.success) {
          setMealRequestsData(reqRes.data);
        }
        if (!res.success) {
          setLoadError(res.error.message);
          return;
        }
        if (res.data) {
          setData(res.data);
        }
      } catch {
        if (!cancelled) {
          setLoadError(
            "Unable to load Meals & Meal Plan workspace right now.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadWorkspace();
    return () => {
      cancelled = true;
    };
  }, [
    selectedPropertyId,
    scheduleSearch,
    scheduleDate,
    scheduleSlot,
    scheduleStatus,
    subSearch,
    subStatus,
    attDate,
    attSlot,
    mealReqSearch,
    mealReqStatusFilter,
    reloadToken,
  ]);

  const handleToggleMealService = async () => {
    if (!data || isTogglingService) return;
    setIsTogglingService(true);
    try {
      const nextEnabled = !data.config.mealsServiceEnabled;
      const res = await mealsService.updatePropertyMealConfig({
        propertyId: selectedPropertyId,
        mealsServiceEnabled: nextEnabled,
        mealPolicyNote: data.config.mealPolicyNote,
      });
      if (!res.success) {
        notify({
          variant: "error",
          title: "Could not update dining service",
          description: res.error.message,
        });
        return;
      }
      setReloadToken((n) => n + 1);
      notify({
        variant: "success",
        title: nextEnabled ? "Meal service enabled" : "Meal service paused",
        description: nextEnabled
          ? `${activeProperty?.name ?? "Property"} dining menus and plans are now active.`
          : `${activeProperty?.name ?? "Property"} now displays as a room-only stay without active meal catering.`,
      });
    } finally {
      setIsTogglingService(false);
    }
  };

  const config = data?.config;
  const summary = data?.summary;
  const slotOptions = data?.slotOptions ?? [];
  const schedules = data?.schedules ?? [];
  const plans = data?.plans ?? [];
  const activePlans = plans.filter((p) => p.status === "ACTIVE");
  const subscriptions = data?.subscriptions ?? [];
  const attendance = data?.attendance ?? [];

  const hasScheduleFilters = Boolean(
    scheduleSearch.trim() ||
      scheduleDate ||
      scheduleSlot !== "ALL" ||
      scheduleStatus !== "ALL",
  );
  const hasSubFilters = Boolean(subSearch.trim() || subStatus !== "ALL");
  const hasAttFilters = Boolean(attDate || attSlot !== "ALL");

  const scheduleColumns: DataTableColumn<OwnerMealScheduleEntryDto>[] = [
    {
      key: "date",
      header: "Date & Day",
      renderCell: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-[#191B32]">
            {formatDateLabel(row.scheduleDate)}
          </p>
          <p className="text-[#5B6074]">{row.dayLabel}</p>
        </div>
      ),
    },
    {
      key: "slot",
      header: "Meal Slot",
      renderCell: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-[#191B32]">{row.slotLabel}</p>
          <p className="text-[#5B6074]">{row.timeWindow}</p>
        </div>
      ),
    },
    {
      key: "dish",
      header: "Menu Dish & Summary",
      renderCell: (row) => (
        <div className="min-w-[220px] space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] font-semibold text-[#4138C2]">
              {row.scheduleReference}
            </span>
            <p className="font-semibold text-[#191B32]">{row.mealName}</p>
          </div>
          <p className="line-clamp-2 text-xs text-[#5B6074]">
            {row.description}
          </p>
        </div>
      ),
    },
    {
      key: "diet",
      header: "Diet",
      renderCell: (row) => (
        <StatusBadge status={`DIET_${row.dietType}`} showDot={false} />
      ),
    },
    {
      key: "status",
      header: "Visibility",
      renderCell: (row) => <StatusBadge status={row.publishStatus} />,
    },
    {
      key: "action",
      header: "",
      className: "text-right",
      renderCell: (row) => (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setEditingSchedule(row);
            setScheduleDialogOpen(true);
          }}
        >
          <Edit3 className="mr-1.5 h-3.5 w-3.5" />
          Edit
        </Button>
      ),
    },
  ];

  const subColumns: DataTableColumn<OwnerMealSubscriptionDto>[] = [
    {
      key: "ref",
      header: "Subscription",
      renderCell: (row) => (
        <div className="text-xs">
          <span className="font-mono font-semibold text-[#4138C2]">
            {row.subscriptionReference}
          </span>
          <p className="font-semibold text-[#191B32]">{row.residentName}</p>
          <p className="text-[#5B6074]">
            {row.residentReference}
            {row.assignedRoomNo ? ` • ${row.assignedRoomNo}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "plan",
      header: "Meal Plan",
      renderCell: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-[#191B32]">{row.mealPlanName}</p>
          <p className="text-[#5B6074]">
            {formatMoney(row.planPrice)} /{" "}
            {row.billingInterval === "WEEKLY" ? "week" : "month"}
          </p>
        </div>
      ),
    },
    {
      key: "period",
      header: "Subscription Period",
      renderCell: (row) => (
        <div className="text-xs">
          <p className="font-medium text-[#191B32]">
            From {formatDateLabel(row.startDate)}
          </p>
          <p className="text-[#5B6074]">
            {row.endDate
              ? `Ends ${formatDateLabel(row.endDate)}`
              : "Open-ended"}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (row) => <StatusBadge status={row.status} />,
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
          onClick={() => setActiveSubscription(row)}
        >
          Manage
        </Button>
      ),
    },
  ];

  const attendanceColumns: DataTableColumn<OwnerMealAttendanceDto>[] = [
    {
      key: "date",
      header: "Date & Slot",
      renderCell: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-[#191B32]">
            {formatDateLabel(row.attendanceDate)}
          </p>
          <p className="text-[#5B6074]">{row.slotLabel}</p>
        </div>
      ),
    },
    {
      key: "resident",
      header: "Resident",
      renderCell: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-[#191B32]">{row.residentName}</p>
          <p className="text-[#5B6074]">
            {row.residentReference}
            {row.assignedRoomNo ? ` • ${row.assignedRoomNo}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "sub",
      header: "Plan Link",
      renderCell: (row) => (
        <span className="text-xs text-[#5B6074]">
          {row.subscriptionId ? "Active subscriber" : "Walk-in / Non-subscriber"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Meal Status",
      renderCell: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "notes",
      header: "Notes",
      renderCell: (row) => (
        <span className="text-xs text-[#5B6074]">
          {row.notes ?? row.attendanceReference}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E4E3EA] bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-[#191B32]">
              Meals &amp; Meal Plan Management
            </h1>
            {activeProperty ? (
              <Badge variant="lilac">
                <Building2 className="mr-1 h-3 w-3" />
                {activeProperty.name} ({activeProperty.code})
              </Badge>
            ) : null}
            {config ? (
              <Badge
                variant={config.mealsServiceEnabled ? "success" : "neutral"}
              >
                {config.mealsServiceEnabled
                  ? "Dining Service Active"
                  : "Dining Service Off"}
              </Badge>
            ) : null}
          </div>
          <p className="text-sm text-[#5B6074]">
            Manage daily menus, meal plans, resident meal subscriptions, and dining hall attendance separately from finance and inventory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {config ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleToggleMealService}
              disabled={isTogglingService}
            >
              <Power className="mr-1.5 h-3.5 w-3.5" />
              {config.mealsServiceEnabled
                ? "Disable Meal Service"
                : "Enable Meal Service"}
            </Button>
          ) : null}
          <Button
            type="button"
            disabled={!config?.mealsServiceEnabled}
            onClick={() => {
              setEditingSchedule(null);
              setScheduleDialogOpen(true);
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Schedule Meal
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      {isLoading && !summary ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : summary ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-[#E4E3EA]">
            <CardHeader className="pb-1.5 pt-3.5">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                Active Meal Plans
                <Sparkles className="h-3.5 w-3.5 text-[#4138C2]" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3.5">
              <p className="font-heading text-2xl font-bold text-[#191B32]">
                {summary.activePlansCount}
              </p>
              <p className="text-xs text-[#5B6074]">
                {summary.totalPlansCount} configured plans total
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#E4E3EA]">
            <CardHeader className="pb-1.5 pt-3.5">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                Active Subscriptions
                <Users className="h-3.5 w-3.5 text-emerald-600" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3.5">
              <p className="font-heading text-2xl font-bold text-[#191B32]">
                {summary.activeSubscriptionsCount}
              </p>
              <p className="text-xs text-[#5B6074]">
                {summary.pausedSubscriptionsCount} paused resident plans
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#E4E3EA]">
            <CardHeader className="pb-1.5 pt-3.5">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                Today&apos;s Scheduled Meals
                <Utensils className="h-3.5 w-3.5 text-amber-600" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3.5">
              <p className="font-heading text-2xl font-bold text-[#191B32]">
                {summary.todayScheduledMealsCount}
              </p>
              <p className="text-xs text-[#5B6074]">
                {summary.todayPublishedMealsCount} published on public /menu
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#E4E3EA]">
            <CardHeader className="pb-1.5 pt-3.5">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[#5B6074]">
                Today&apos;s Meal Attendance
                <ClipboardCheck className="h-3.5 w-3.5 text-[#4138C2]" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3.5">
              <p className="font-heading text-2xl font-bold text-[#191B32]">
                {summary.todayAttendancePresentCount}
              </p>
              <p className="text-xs text-[#5B6074]">
                {summary.todayAttendanceLoggedCount} dining logs recorded today
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {loadError ? (
        <ErrorState
          title="Could not load Meals workspace"
          message={loadError}
          onRetry={() => setReloadToken((n) => n + 1)}
        />
      ) : config && !config.mealsServiceEnabled ? (
        <div className="space-y-4">
          <Card className="border-[#E4E3EA]">
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7F6F2] text-[#5B6074]">
                <PauseCircle className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-heading text-lg font-semibold text-[#191B32]">
                In-house meal service is not active for {activeProperty?.name}
              </h2>
              <p className="mt-1.5 max-w-lg text-sm text-[#5B6074]">
                Not every StayNest property offers meal catering. Room-only stays do not display fabricated weekly menus, subscriptions, or meal counts. Enable in-house dining above or below to manage menus and plans.
              </p>
              <Button
                type="button"
                className="mt-5"
                onClick={handleToggleMealService}
                disabled={isTogglingService}
              >
                <Power className="mr-1.5 h-4 w-4" />
                Enable Meal Service for {activeProperty?.name}
              </Button>
            </CardContent>
          </Card>

          {mealRequestsData && mealRequestsData.items.length > 0 && (
            <OwnerMealRequestsTab
              propertyId={selectedPropertyId}
              data={mealRequestsData}
              statusFilter={mealReqStatusFilter}
              searchText={mealReqSearch}
              onStatusFilterChange={setMealReqStatusFilter}
              onSearchTextChange={setMealReqSearch}
              onReviewed={() => setReloadToken((n) => n + 1)}
            />
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {(mealRequestsData?.pendingCount ?? 0) > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/80 px-4 py-3 text-xs">
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <p className="font-semibold text-[#191B32]">
                    {mealRequestsData?.pendingCount} resident meal subscription{" "}
                    {mealRequestsData?.pendingCount === 1
                      ? "request awaits"
                      : "requests await"}{" "}
                    Owner approval
                  </p>
                  <p className="mt-0.5 text-[#5B6074]">
                    Approving applies plan changes directly without fabricating meal attendance or Finance charges.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setActiveTab("requests")}
              >
                Review meal requests ({mealRequestsData?.pendingCount})
              </Button>
            </div>
          )}

          <Tabs
            value={activeTab}
            onValueChange={(val) =>
              setActiveTab(
                val as
                  | "schedule"
                  | "plans"
                  | "subscriptions"
                  | "attendance"
                  | "requests",
              )
            }
            className="space-y-4"
          >
            <TabsList className="flex flex-wrap">
              <TabsTrigger value="schedule">Menu Schedule</TabsTrigger>
              <TabsTrigger value="plans">Meal Plans</TabsTrigger>
              <TabsTrigger value="subscriptions">
                Resident Subscriptions
              </TabsTrigger>
              <TabsTrigger value="attendance">Meal Attendance</TabsTrigger>
              <TabsTrigger value="requests">
                Resident Requests ({mealRequestsData?.pendingCount ?? 0})
              </TabsTrigger>
            </TabsList>

          {/* TAB 1: MENU SCHEDULE */}
          <TabsContent value="schedule" className="space-y-4">
            <Card className="border-[#E4E3EA]">
              <CardContent className="grid gap-3 pt-5 md:grid-cols-2 lg:grid-cols-5">
                <div className="relative md:col-span-2">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6074]" />
                  <Input
                    value={scheduleSearch}
                    onChange={(e) => setScheduleSearch(e.target.value)}
                    placeholder="Search dish, meal ref, or day..."
                    aria-label="Search meal schedule"
                    className="pl-9"
                  />
                </div>

                <Input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  aria-label="Filter schedule by date"
                />

                <Select
                  value={scheduleSlot}
                  onValueChange={(v) =>
                    setScheduleSlot(v as MealSlotCode | "ALL")
                  }
                >
                  <SelectTrigger aria-label="Filter by meal slot">
                    <SelectValue placeholder="All meal slots" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All meal slots</SelectItem>
                    {slotOptions.map((opt) => (
                      <SelectItem key={opt.code} value={opt.code}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex items-center gap-2">
                  <Select
                    value={scheduleStatus}
                    onValueChange={(v) =>
                      setScheduleStatus(v as MealPublishStatus | "ALL")
                    }
                  >
                    <SelectTrigger aria-label="Filter by publish status">
                      <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All statuses</SelectItem>
                      <SelectItem value="PUBLISHED">Published</SelectItem>
                      <SelectItem value="DRAFT">Draft</SelectItem>
                    </SelectContent>
                  </Select>

                  {hasScheduleFilters ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setScheduleSearch("");
                        setScheduleDate("");
                        setScheduleSlot("ALL");
                        setScheduleStatus("ALL");
                      }}
                      aria-label="Reset schedule filters"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>

            {schedules.length === 0 ? (
              <Card className="border-[#E4E3EA]">
                <CardContent className="flex flex-col items-center justify-center py-10 text-center">
                  <Inbox className="h-8 w-8 text-[#4138C2]" />
                  <h2 className="mt-3 font-heading text-base font-semibold text-[#191B32]">
                    No meal entries match current filters
                  </h2>
                  <p className="mt-1 text-sm text-[#5B6074]">
                    Add a meal slot for a specific date or clear active filters.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="hidden lg:block">
                  <DataTable
                    columns={scheduleColumns}
                    data={schedules}
                    getRowKey={(r) => r.id}
                  />
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:hidden">
                  {schedules.map((row) => (
                    <Card key={row.id} className="border-[#E4E3EA]">
                      <CardContent className="space-y-3 pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-[#4138C2]">
                            {row.scheduleReference}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <StatusBadge
                              status={`DIET_${row.dietType}`}
                              showDot={false}
                            />
                            <StatusBadge status={row.publishStatus} />
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#5B6074]">
                            {formatDateLabel(row.scheduleDate)} ({row.dayLabel}) •{" "}
                            {row.slotLabel}
                          </p>
                          <h3 className="mt-0.5 font-heading text-base font-semibold text-[#191B32]">
                            {row.mealName}
                          </h3>
                          <p className="mt-1 text-xs text-[#5B6074]">
                            {row.description}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={() => {
                            setEditingSchedule(row);
                            setScheduleDialogOpen(true);
                          }}
                        >
                          <Edit3 className="mr-1.5 h-3.5 w-3.5" />
                          Edit Menu Entry
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}

            {/* Weekly Overview Summary (Mon-Sun) */}
            <Card className="border-[#E4E3EA]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CalendarDays className="h-4 w-4 text-[#4138C2]" />
                  Weekly Dining Schedule Summary (Mon–Sun)
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {MEAL_DAY_ORDER.map((day) => {
                  const dayEntries = schedules.filter(
                    (s) => s.dayCode === day.dayCode,
                  );
                  return (
                    <div
                      key={day.dayCode}
                      className="rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3 text-xs"
                    >
                      <p className="font-heading text-sm font-semibold text-[#191B32]">
                        {day.dayLabel}
                      </p>
                      {dayEntries.length === 0 ? (
                        <p className="mt-2 text-[#5B6074]">
                          No entries scheduled for {day.dayLabel}.
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-1.5">
                          {dayEntries.map((item) => (
                            <li
                              key={item.id}
                              className="rounded-lg bg-white p-2 shadow-xs"
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-semibold text-[#4138C2]">
                                  {item.slotLabel}
                                </span>
                                <StatusBadge status={item.publishStatus} />
                              </div>
                              <p className="mt-0.5 font-medium text-[#191B32]">
                                {item.mealName}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: MEAL PLANS */}
          <TabsContent value="plans" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#5B6074]">
                Configure dining packages available for resident meal subscriptions at {activeProperty?.name}. Plan definitions do not auto-post invoices.
              </p>
              <Button
                type="button"
                onClick={() => {
                  setEditingPlan(null);
                  setPlanDialogOpen(true);
                }}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Add Meal Plan
              </Button>
            </div>

            {plans.length === 0 ? (
              <Card className="border-[#E4E3EA]">
                <CardContent className="py-10 text-center text-sm text-[#5B6074]">
                  No meal plans configured for {activeProperty?.name} yet.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {plans.map((plan) => (
                  <Card key={plan.id} className="flex flex-col border-[#E4E3EA]">
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[#4138C2]">
                          {plan.planReference}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <StatusBadge
                            status={`DIET_${plan.dietType}`}
                            showDot={false}
                          />
                          <StatusBadge status={plan.status} />
                        </div>
                      </div>
                      <CardTitle className="pt-1 font-heading text-lg text-[#191B32]">
                        {plan.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <p className="text-xs leading-relaxed text-[#5B6074]">
                          {plan.description}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {plan.includedSlots.map((slot) => (
                            <Badge key={slot} variant="lilac" className="text-[11px]">
                              {slotOptions.find((o) => o.code === slot)?.label ??
                                slot}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-[#E4E3EA] pt-3">
                        <div>
                          <p className="font-heading text-lg font-bold text-[#191B32]">
                            {formatMoney(plan.monthlyPrice)}
                          </p>
                          <p className="text-[11px] text-[#5B6074]">
                            per{" "}
                            {plan.billingInterval === "WEEKLY"
                              ? "week (demo fee)"
                              : "month (demo fee)"}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingPlan(plan);
                            setPlanDialogOpen(true);
                          }}
                        >
                          <Edit3 className="mr-1.5 h-3.5 w-3.5" />
                          Edit
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* TAB 3: RESIDENT SUBSCRIPTIONS */}
          <TabsContent value="subscriptions" className="space-y-4">
            <Card className="border-[#E4E3EA]">
              <CardContent className="flex flex-col gap-3 pt-5 md:flex-row md:items-center md:justify-between">
                <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="relative sm:col-span-2 lg:col-span-2">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6074]" />
                    <Input
                      value={subSearch}
                      onChange={(e) => setSubSearch(e.target.value)}
                      placeholder="Search MSUB ref, resident, or plan..."
                      aria-label="Search meal subscriptions"
                      className="pl-9"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Select
                      value={subStatus}
                      onValueChange={(v) =>
                        setSubStatus(v as MealSubscriptionStatus | "ALL")
                      }
                    >
                      <SelectTrigger aria-label="Filter subscriptions by status">
                        <SelectValue placeholder="All statuses" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">All statuses</SelectItem>
                        <SelectItem value="ACTIVE">Active</SelectItem>
                        <SelectItem value="PAUSED">Paused</SelectItem>
                        <SelectItem value="CANCELLED">Cancelled</SelectItem>
                        <SelectItem value="EXPIRED">Expired</SelectItem>
                      </SelectContent>
                    </Select>
                    {hasSubFilters ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setSubSearch("");
                          setSubStatus("ALL");
                        }}
                        aria-label="Reset subscription filters"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    ) : null}
                  </div>
                </div>

                <Button
                  type="button"
                  onClick={() => setSubDialogOpen(true)}
                  className="shrink-0"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Enroll Resident
                </Button>
              </CardContent>
            </Card>

            {subscriptions.length === 0 ? (
              <Card className="border-[#E4E3EA]">
                <CardContent className="py-10 text-center text-sm text-[#5B6074]">
                  No meal subscriptions found matching current filters.
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="hidden lg:block">
                  <DataTable
                    columns={subColumns}
                    data={subscriptions}
                    getRowKey={(r) => r.id}
                  />
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:hidden">
                  {subscriptions.map((sub) => (
                    <Card key={sub.id} className="border-[#E4E3EA]">
                      <CardContent className="space-y-3 pt-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-[#4138C2]">
                            {sub.subscriptionReference}
                          </span>
                          <StatusBadge status={sub.status} />
                        </div>
                        <div>
                          <h3 className="font-heading text-base font-semibold text-[#191B32]">
                            {sub.residentName}
                          </h3>
                          <p className="text-xs text-[#5B6074]">
                            {sub.residentReference}
                            {sub.assignedRoomNo ? ` • ${sub.assignedRoomNo}` : ""}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#F7F6F2] p-3 text-xs">
                          <p className="font-semibold text-[#191B32]">
                            {sub.mealPlanName}
                          </p>
                          <p className="text-[#5B6074]">
                            Start {formatDateLabel(sub.startDate)}
                            {sub.endDate
                              ? ` • Ends ${formatDateLabel(sub.endDate)}`
                              : " • Open-ended"}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={() => setActiveSubscription(sub)}
                        >
                          Manage Subscription
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </TabsContent>

          {/* TAB 4: MEAL ATTENDANCE (SEPARATE FROM SUBSCRIPTIONS) */}
          <TabsContent value="attendance" className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs text-indigo-950">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4138C2]" />
              <p>
                <strong>Explicit Meal Attendance:</strong> Having an active subscription does not auto-mark meals as served. Every dining log below is recorded explicitly by date and slot without deducting kitchen stock.
              </p>
            </div>

            <Card className="border-[#E4E3EA]">
              <CardContent className="flex flex-col gap-3 pt-5 md:flex-row md:items-center md:justify-between">
                <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Input
                    type="date"
                    value={attDate}
                    onChange={(e) => setAttDate(e.target.value)}
                    aria-label="Filter attendance by date"
                  />
                  <Select
                    value={attSlot}
                    onValueChange={(v) => setAttSlot(v as MealSlotCode | "ALL")}
                  >
                    <SelectTrigger aria-label="Filter attendance by slot">
                      <SelectValue placeholder="All meal slots" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All meal slots</SelectItem>
                      {slotOptions.map((opt) => (
                        <SelectItem key={opt.code} value={opt.code}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {hasAttFilters ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setAttDate("");
                        setAttSlot("ALL");
                      }}
                    >
                      <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                      Reset Filters
                    </Button>
                  ) : null}
                </div>

                <Button
                  type="button"
                  onClick={() => setAttendanceDialogOpen(true)}
                  className="shrink-0"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Log Meal Attendance
                </Button>
              </CardContent>
            </Card>

            {attendance.length === 0 ? (
              <Card className="border-[#E4E3EA]">
                <CardContent className="py-10 text-center text-sm text-[#5B6074]">
                  No meal attendance records logged for the selected date/slot yet.
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="hidden lg:block">
                  <DataTable
                    columns={attendanceColumns}
                    data={attendance}
                    getRowKey={(r) => r.id}
                  />
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:hidden">
                  {attendance.map((att) => (
                    <Card key={att.id} className="border-[#E4E3EA]">
                      <CardContent className="space-y-2.5 pt-4 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#4138C2]">
                            {att.attendanceReference}
                          </span>
                          <StatusBadge status={att.status} />
                        </div>
                        <p className="font-heading text-sm font-semibold text-[#191B32]">
                          {att.residentName} ({att.residentReference})
                        </p>
                        <p className="text-[#5B6074]">
                          {formatDateLabel(att.attendanceDate)} • {att.slotLabel}
                          {att.assignedRoomNo ? ` • ${att.assignedRoomNo}` : ""}
                        </p>
                        {att.notes ? (
                          <p className="text-[#5B6074]">{att.notes}</p>
                        ) : null}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </TabsContent>

          {/* TAB 5: RESIDENT MEAL REQUESTS */}
          <TabsContent value="requests">
            <OwnerMealRequestsTab
              propertyId={selectedPropertyId}
              data={mealRequestsData}
              statusFilter={mealReqStatusFilter}
              searchText={mealReqSearch}
              onStatusFilterChange={setMealReqStatusFilter}
              onSearchTextChange={setMealReqSearch}
              onReviewed={() => setReloadToken((n) => n + 1)}
            />
          </TabsContent>
        </Tabs>
        </div>
      )}

      {/* Dialogs */}
      <MealScheduleDialog
        open={scheduleDialogOpen}
        onOpenChange={setScheduleDialogOpen}
        propertyId={selectedPropertyId}
        propertyName={activeProperty?.name ?? "Selected Property"}
        slotOptions={slotOptions}
        editingEntry={editingSchedule}
        onSaved={(saved, mode) => {
          setReloadToken((n) => n + 1);
          notify({
            variant: "success",
            title:
              mode === "edit"
                ? `Updated ${saved.scheduleReference}`
                : `Scheduled ${saved.scheduleReference}`,
            description: `${saved.mealName} (${saved.slotLabel}) saved as ${saved.publishStatus}.`,
          });
        }}
      />

      <MealPlanDialog
        open={planDialogOpen}
        onOpenChange={setPlanDialogOpen}
        propertyId={selectedPropertyId}
        propertyName={activeProperty?.name ?? "Selected Property"}
        slotOptions={slotOptions}
        editingPlan={editingPlan}
        onSaved={(saved, mode) => {
          setReloadToken((n) => n + 1);
          notify({
            variant: "success",
            title:
              mode === "edit"
                ? `Updated ${saved.planReference}`
                : `Created ${saved.planReference}`,
            description: `${saved.name} (${formatMoney(saved.monthlyPrice)}) saved.`,
          });
        }}
      />

      <MealSubscriptionDialog
        open={subDialogOpen}
        onOpenChange={setSubDialogOpen}
        propertyId={selectedPropertyId}
        propertyName={activeProperty?.name ?? "Selected Property"}
        eligibleResidents={data?.eligibleResidents ?? []}
        activePlans={activePlans}
        onCreated={(created) => {
          setReloadToken((n) => n + 1);
          notify({
            variant: "success",
            title: `Enrolled ${created.subscriptionReference}`,
            description: `${created.residentName} subscribed to ${created.mealPlanName}.`,
          });
        }}
      />

      <MealAttendanceDialog
        open={attendanceDialogOpen}
        onOpenChange={setAttendanceDialogOpen}
        propertyId={selectedPropertyId}
        propertyName={activeProperty?.name ?? "Selected Property"}
        slotOptions={slotOptions}
        attendanceResidents={data?.attendanceResidents ?? []}
        onRecorded={(created) => {
          setReloadToken((n) => n + 1);
          notify({
            variant: "success",
            title: `Logged ${created.attendanceReference}`,
            description: `${created.residentName} marked ${created.status} for ${created.slotLabel}.`,
          });
        }}
      />

      {/* Manage Subscription Drawer */}
      <MealSubscriptionDrawer
        subscription={activeSubscription}
        activePlans={activePlans}
        open={Boolean(activeSubscription)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setActiveSubscription(null);
        }}
        onUpdated={(updated, actionText) => {
          setActiveSubscription(updated);
          setReloadToken((n) => n + 1);
          notify({
            variant: "success",
            title: `${updated.subscriptionReference} updated`,
            description: actionText,
          });
        }}
      />
    </div>
  );
}

function MealSubscriptionDrawer({
  subscription,
  activePlans,
  open,
  onOpenChange,
  onUpdated,
}: {
  subscription: OwnerMealSubscriptionDto | null;
  activePlans: OwnerMealPlanDto[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: (updated: OwnerMealSubscriptionDto, actionLabel: string) => void;
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>
            {subscription
              ? `${subscription.subscriptionReference} — ${subscription.residentName}`
              : "Subscription Details"}
          </DrawerTitle>
          <DrawerDescription>
            Manage meal plan changes, pause/resume status, and audit history.
          </DrawerDescription>
        </DrawerHeader>
        {subscription ? (
          <SubscriptionDrawerBody
            key={`${subscription.id}_${subscription.updatedAtIso}`}
            subscription={subscription}
            activePlans={activePlans}
            onUpdated={onUpdated}
          />
        ) : null}
      </DrawerContent>
    </Drawer>
  );
}

function SubscriptionDrawerBody({
  subscription,
  activePlans,
  onUpdated,
}: {
  subscription: OwnerMealSubscriptionDto;
  activePlans: OwnerMealPlanDto[];
  onUpdated: (updated: OwnerMealSubscriptionDto, actionLabel: string) => void;
}) {
  const [selectedPlanId, setSelectedPlanId] = React.useState(
    subscription.mealPlanId,
  );
  const [note, setNote] = React.useState("");
  const [confirmCancelOpen, setConfirmCancelOpen] = React.useState(false);
  const [isMutating, setIsMutating] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const isTerminal =
    subscription.status === "CANCELLED" || subscription.status === "EXPIRED";
  const allowedTargets = getAllowedMealSubscriptionTransitions(
    subscription.status,
  );

  const runMutation = async (payload: {
    targetStatus?: MealSubscriptionStatus;
    newMealPlanId?: string;
    note?: string;
  }) => {
    if (isMutating) return;
    setIsMutating(true);
    setErrorMsg(null);
    try {
      const res = await mealsService.transitionMealSubscription({
        propertyId: subscription.propertyId,
        subscriptionId: subscription.id,
        ...payload,
      });
      if (!res.success) {
        setErrorMsg(res.error.message);
        return;
      }
      if (res.data) {
        setConfirmCancelOpen(false);
        setNote("");
        onUpdated(
          res.data,
          payload.newMealPlanId
            ? `Switched to ${res.data.mealPlanName}`
            : `Updated status to ${res.data.status}`,
        );
      }
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <div className="space-y-5 overflow-y-auto px-5 pb-8 pt-2 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={subscription.status} />
        <Badge variant="lilac">{subscription.mealPlanName}</Badge>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>{errorMsg}</p>
        </div>
      ) : null}

      <div className="space-y-2 rounded-2xl border border-[#E4E3EA] bg-[#F7F6F2] p-4 text-xs">
        <div className="flex justify-between gap-2">
          <span className="text-[#5B6074]">Resident</span>
          <strong className="text-[#191B32]">
            {subscription.residentName} ({subscription.residentReference})
          </strong>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-[#5B6074]">Plan fee reference</span>
          <strong className="text-[#191B32]">
            {formatMoney(subscription.planPrice)} /{" "}
            {subscription.billingInterval === "WEEKLY" ? "week" : "month"}
          </strong>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-[#5B6074]">Period</span>
          <strong className="text-[#191B32]">
            {formatDateLabel(subscription.startDate)}
            {subscription.endDate
              ? ` → ${formatDateLabel(subscription.endDate)}`
              : " (Open-ended)"}
          </strong>
        </div>
      </div>

      {!isTerminal ? (
        <div className="space-y-4 rounded-2xl border border-[#E4E3EA] bg-white p-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6074]">
              Change Active Meal Plan
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select
                value={selectedPlanId}
                onValueChange={setSelectedPlanId}
                disabled={isMutating}
              >
                <SelectTrigger aria-label="Change subscription meal plan">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {activePlans.map((plan) => (
                    <SelectItem key={plan.id} value={plan.id}>
                      {plan.name} ({formatMoney(plan.monthlyPrice)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                disabled={
                  isMutating || selectedPlanId === subscription.mealPlanId
                }
                onClick={() => runMutation({ newMealPlanId: selectedPlanId })}
              >
                Update Plan
              </Button>
            </div>
          </div>

          <div className="border-t border-[#E4E3EA] pt-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6074]">
              Subscription Status Actions
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {allowedTargets.includes("PAUSED") ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isMutating}
                  onClick={() => runMutation({ targetStatus: "PAUSED" })}
                >
                  <PauseCircle className="mr-1.5 h-3.5 w-3.5" />
                  Pause Subscription
                </Button>
              ) : null}
              {allowedTargets.includes("ACTIVE") ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={isMutating}
                  onClick={() => runMutation({ targetStatus: "ACTIVE" })}
                >
                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                  Resume Subscription
                </Button>
              ) : null}
              {allowedTargets.includes("CANCELLED") ? (
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={isMutating}
                  onClick={() => setConfirmCancelOpen(true)}
                >
                  Cancel Subscription
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <div className="space-y-2.5 rounded-2xl border border-[#E4E3EA] bg-white p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5B6074]">
          <Clock className="h-3.5 w-3.5 text-[#4138C2]" />
          Subscription Activity History
        </p>
        <ol className="space-y-2">
          {[...subscription.activityLog].reverse().map((act) => (
            <li
              key={act.id}
              className="rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3 text-xs"
            >
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#191B32]">
                  {act.action}
                </span>
                <span className="text-[11px] text-[#5B6074]">
                  {formatDateLabel(act.timestampIso.slice(0, 10))}
                </span>
              </div>
              {act.note ? (
                <p className="mt-1 text-[#191B32]">{act.note}</p>
              ) : null}
            </li>
          ))}
        </ol>
      </div>

      <Dialog open={confirmCancelOpen} onOpenChange={setConfirmCancelOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Meal Subscription</DialogTitle>
            <DialogDescription>
              Cancelling {subscription.subscriptionReference} permanently ends
              future enrollment for this cycle without altering resident stay or
              rent invoices.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional cancellation note..."
            disabled={isMutating}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmCancelOpen(false)}
              disabled={isMutating}
            >
              Back
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isMutating}
              onClick={() =>
                runMutation({
                  targetStatus: "CANCELLED",
                  note: note.trim() || undefined,
                })
              }
            >
              {isMutating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Cancelling...
                </>
              ) : (
                "Confirm Cancel Subscription"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
