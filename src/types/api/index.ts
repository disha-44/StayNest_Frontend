import type { PaginationMeta, SortDirection } from "@/types/common";

export type SupportedHttpErrorStatus =
  | 400
  | 401
  | 403
  | 404
  | 409
  | 422
  | 429
  | 500;

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "INTERNAL_SERVER_ERROR"
  | "NETWORK_ERROR";

export interface ApiMeta {
  pagination?: PaginationMeta;
  timestamp?: string;
  propertyId?: string;
  source?: "mock" | "api";
  [key: string]: unknown;
}

export interface ApiErrorDetail {
  code: ApiErrorCode;
  status: SupportedHttpErrorStatus;
  message: string;
  fieldErrors?: Record<string, string[]>;
  retryAfterSeconds?: number;
}

export interface ApiSuccessResponse<TData> {
  success: true;
  data: TData;
  meta: ApiMeta;
  requestId: string;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorDetail;
  meta?: ApiMeta;
  requestId: string;
}

export type ApiResponse<TData> = ApiSuccessResponse<TData> | ApiErrorResponse;

export interface ListQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortDir?: SortDirection;
  propertyId?: string;
  filters?: Record<string, string | number | boolean | undefined>;
}

export interface ApiRequestConfig {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  propertyId?: string;
  idempotencyKey?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
}
