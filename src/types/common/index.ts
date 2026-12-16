export type EntityId = string;

export type ISODateString = string;

export type CurrencyCode = "INR";

export type PortalKind =
  | "public"
  | "auth"
  | "owner"
  | "resident"
  | "staff"
  | "platform-admin";

export type RoleCode =
  | "PLATFORM_SUPER_ADMIN"
  | "ORG_OWNER"
  | "ORG_ADMIN"
  | "PROPERTY_MANAGER"
  | "RECEPTIONIST"
  | "ACCOUNTANT"
  | "STOREKEEPER"
  | "KITCHEN_STAFF"
  | "HOUSEKEEPING"
  | "SECURITY"
  | "RESIDENT"
  | "GUEST";

export type PermissionCode =
  | "platform.manage"
  | "org.manage"
  | "property.manage"
  | "room.publish"
  | "booking.create"
  | "stay.checkin"
  | "invoice.issue"
  | "payment.record"
  | "refund.approve"
  | "stock.issue"
  | "workorder.assign"
  | "kyc.verify"
  | "report.export"
  | "cms.publish"
  | "staff.manage";

export type SortDirection = "asc" | "desc";

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface SelectOption<TValue extends string = string> {
  label: string;
  value: TValue;
  description?: string;
  disabled?: boolean;
}

export interface AsyncViewState<TData> {
  status: "idle" | "loading" | "success" | "empty" | "error";
  data: TData | null;
  error: {
    status: number;
    code: string;
    message: string;
  } | null;
  requestId?: string;
}
