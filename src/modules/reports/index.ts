export {
  buildCsvContent,
  buildSafeReportFilename,
  sanitizeCsvCell,
  triggerCsvDownload,
} from "@/lib/utils/csv";
export {
  REPORT_PERIOD_OPTIONS,
  resolveReportDateRange,
  type ResolvedReportRangeResult,
} from "@/lib/validations/reports";
export { reportsService } from "@/mock/services/portal-services";
export type {
  OccupancyStatsDto,
  OwnerBookingsResidentsReportDto,
  OwnerDashboardSummaryDto,
  OwnerIncomeExpenseReportDto,
  OwnerInventoryReportDto,
  OwnerMealsReportDto,
  OwnerOccupancyReportDto,
  OwnerReportsQueryParams,
  OwnerReportsWorkspaceDto,
  OwnerServicesReportDto,
  ReportBookingRowDto,
  ReportBookingTrendPointDto,
  ReportCategoryKey,
  ReportInventoryCategoryPointDto,
  ReportInventoryReconciliationRowDto,
  ReportMealAttendanceTrendPointDto,
  ReportMealSlotAttendancePointDto,
  ReportPaymentModePointDto,
  ReportPeriodKey,
  ReportResidentCategoryPointDto,
  ReportResidentRowDto,
  ReportRoomOccupancyRowDto,
  ReportServiceCategoryPointDto,
  ReportServiceRowDto,
  ReportStatusCountDto,
  RoomCategoryOccupancyPointDto,
} from "@/types/entities";

export const REPORTS_MODULE = {
  key: "reports",
  label: "Reports & Analytics",
  permissions: ["report.export"] as const,
} as const;
