export { resolveReportingPeriodRange } from "@/lib/constants/finance";
export {
  ownerExpenseSchema,
  recordOwnerPaymentSchema,
  type OwnerExpenseFormValues,
  type RecordOwnerPaymentValues,
} from "@/lib/validations/finance";
export { financeService } from "@/mock/services/portal-services";
export type {
  DynamicMasterOptionDto,
  FinanceCategoryTotalDto,
  FinanceReportingPeriod,
  MonthlyFinancePointDto,
  MonthlyRevenuePointDto,
  ObligationDueStatus,
  OwnerBookingDto,
  OwnerExpenseRecordDto,
  OwnerExpenseSortOption,
  OwnerExpenseStatus,
  OwnerFinanceQueryParams,
  OwnerFinanceResultDto,
  OwnerFinanceSummaryDto,
  OwnerObligationSortOption,
  OwnerPaymentCategoryCode,
  OwnerPaymentModeCode,
  OwnerPaymentRecordDto,
  OwnerPaymentSortOption,
  OwnerRentObligationDto,
  RecordOwnerPaymentInput,
  SaveOwnerExpenseInput,
} from "@/types/entities";

export type InvoiceStatus = "DRAFT" | "ISSUED" | "PART_PAID" | "PAID" | "OVERDUE" | "VOID";

export type PaymentMethod = "UPI" | "CARD" | "NET_BANKING" | "CASH" | "BANK_TRANSFER";

export const FINANCE_MODULE = {
  key: "finance",
  label: "Rent & Finance",
  permissions: ["invoice.issue", "payment.record", "refund.approve"] as const,
} as const;
