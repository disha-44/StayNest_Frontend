import type {
  ApiErrorCode,
  ApiErrorDetail,
  SupportedHttpErrorStatus,
} from "@/types/api";

const DEFAULT_ERROR_MAP: Record<
  SupportedHttpErrorStatus,
  { code: ApiErrorCode; message: string }
> = {
  400: {
    code: "BAD_REQUEST",
    message: "The request could not be processed. Please review your input.",
  },
  401: {
    code: "UNAUTHORIZED",
    message: "Your session has expired. Please sign in to continue.",
  },
  403: {
    code: "FORBIDDEN",
    message: "You do not have permission to access this resource.",
  },
  404: {
    code: "NOT_FOUND",
    message: "The requested record could not be found.",
  },
  409: {
    code: "CONFLICT",
    message: "This record changed while you were editing. Refresh to view the latest state.",
  },
  422: {
    code: "VALIDATION_ERROR",
    message: "Some fields require attention before continuing.",
  },
  429: {
    code: "RATE_LIMITED",
    message: "Too many requests were sent. Please wait a moment and try again.",
  },
  500: {
    code: "INTERNAL_SERVER_ERROR",
    message: "An unexpected server error occurred. Please try again shortly.",
  },
};

export class StayNestApiError extends Error {
  public readonly status: SupportedHttpErrorStatus;
  public readonly code: ApiErrorCode;
  public readonly requestId: string;
  public readonly fieldErrors?: Record<string, string[]>;
  public readonly retryAfterSeconds?: number;

  constructor(detail: ApiErrorDetail, requestId: string) {
    super(detail.message);
    this.name = "StayNestApiError";
    this.status = detail.status;
    this.code = detail.code;
    this.requestId = requestId;
    this.fieldErrors = detail.fieldErrors;
    this.retryAfterSeconds = detail.retryAfterSeconds;
  }
}

export function createApiErrorDetail(
  status: SupportedHttpErrorStatus,
  overrides?: Partial<Omit<ApiErrorDetail, "status">>,
): ApiErrorDetail {
  const base = DEFAULT_ERROR_MAP[status];
  return {
    status,
    code: overrides?.code ?? base.code,
    message: overrides?.message ?? base.message,
    fieldErrors: overrides?.fieldErrors,
    retryAfterSeconds: overrides?.retryAfterSeconds,
  };
}

export function normalizeHttpStatus(status: number): SupportedHttpErrorStatus {
  if (
    status === 400 ||
    status === 401 ||
    status === 403 ||
    status === 404 ||
    status === 409 ||
    status === 422 ||
    status === 429 ||
    status === 500
  ) {
    return status;
  }
  if (status >= 500) return 500;
  return 400;
}
