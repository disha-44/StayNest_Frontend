import { appConfig } from "@/lib/config/env";
import {
  createApiErrorDetail,
  normalizeHttpStatus,
  StayNestApiError,
} from "@/lib/api/errors";
import type { ApiRequestConfig, ApiResponse } from "@/types/api";

export interface ApiClient {
  request<TData>(path: string, config?: ApiRequestConfig): Promise<ApiResponse<TData>>;
  get<TData>(
    path: string,
    config?: Omit<ApiRequestConfig, "method" | "body">,
  ): Promise<ApiResponse<TData>>;
  post<TData>(
    path: string,
    body?: unknown,
    config?: Omit<ApiRequestConfig, "method" | "body">,
  ): Promise<ApiResponse<TData>>;
  patch<TData>(
    path: string,
    body?: unknown,
    config?: Omit<ApiRequestConfig, "method" | "body">,
  ): Promise<ApiResponse<TData>>;
  delete<TData>(
    path: string,
    config?: Omit<ApiRequestConfig, "method" | "body">,
  ): Promise<ApiResponse<TData>>;
}

export function generateRequestId(prefix = "SN"): string {
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  const timePart = Date.now().toString(36).slice(-5).toUpperCase();
  return `${prefix}-${timePart}-${randomPart}`;
}

function buildUrl(
  baseUrl: string,
  path: string,
  params?: Record<string, string | number | boolean | undefined>,
): string {
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const full = `${normalizedBase}${normalizedPath}`;

  if (!params) return full;

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value));
    }
  }
  const query = searchParams.toString();
  return query ? `${full}?${query}` : full;
}

export class HttpApiClient implements ApiClient {
  private readonly baseUrl: string;
  private readonly defaultTimeoutMs: number;

  constructor(
    baseUrl: string = appConfig.apiBaseUrl,
    defaultTimeoutMs: number = appConfig.requestTimeoutMs,
  ) {
    this.baseUrl = baseUrl;
    this.defaultTimeoutMs = defaultTimeoutMs;
  }

  async request<TData>(
    path: string,
    config: ApiRequestConfig = {},
  ): Promise<ApiResponse<TData>> {
    const requestId = generateRequestId();
    const method = config.method ?? "GET";
    const url = buildUrl(this.baseUrl, path, config.params);
    const timeoutController = new AbortController();
    const timeoutMs = config.timeoutMs ?? this.defaultTimeoutMs;
    const timer = setTimeout(() => timeoutController.abort(), timeoutMs);

    const signal = config.signal
      ? AbortSignal.any([config.signal, timeoutController.signal])
      : timeoutController.signal;

    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-Request-Id": requestId,
      ...config.headers,
    };

    if (config.propertyId) {
      headers["X-Property-Id"] = config.propertyId;
    }

    if (config.idempotencyKey) {
      headers["Idempotency-Key"] = config.idempotencyKey;
    }

    if (config.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: config.body !== undefined ? JSON.stringify(config.body) : undefined,
        signal,
        credentials: "include",
      });

      const payload = (await response.json().catch(() => null)) as ApiResponse<TData> | null;

      if (!response.ok) {
        const status = normalizeHttpStatus(response.status);
        const detail =
          payload && !payload.success
            ? payload.error
            : createApiErrorDetail(status);
        return {
          success: false,
          error: detail,
          meta: payload?.meta,
          requestId: payload?.requestId ?? requestId,
        };
      }

      if (payload && payload.success) {
        return payload;
      }

      return {
        success: true,
        data: (payload as unknown as TData) ?? (null as TData),
        meta: { source: "api", timestamp: new Date().toISOString() },
        requestId,
      };
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          code: "NETWORK_ERROR",
          message: "Unable to reach the server. Check your connection and try again.",
        }),
        requestId,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  get<TData>(
    path: string,
    config?: Omit<ApiRequestConfig, "method" | "body">,
  ): Promise<ApiResponse<TData>> {
    return this.request<TData>(path, { ...config, method: "GET" });
  }

  post<TData>(
    path: string,
    body?: unknown,
    config?: Omit<ApiRequestConfig, "method" | "body">,
  ): Promise<ApiResponse<TData>> {
    return this.request<TData>(path, { ...config, method: "POST", body });
  }

  patch<TData>(
    path: string,
    body?: unknown,
    config?: Omit<ApiRequestConfig, "method" | "body">,
  ): Promise<ApiResponse<TData>> {
    return this.request<TData>(path, { ...config, method: "PATCH", body });
  }

  delete<TData>(
    path: string,
    config?: Omit<ApiRequestConfig, "method" | "body">,
  ): Promise<ApiResponse<TData>> {
    return this.request<TData>(path, { ...config, method: "DELETE" });
  }
}

export function unwrapApiResponse<TData>(response: ApiResponse<TData>): TData {
  if (!response.success) {
    throw new StayNestApiError(response.error, response.requestId);
  }
  return response.data;
}

export const apiClient = new HttpApiClient();
