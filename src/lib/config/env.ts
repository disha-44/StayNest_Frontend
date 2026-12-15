export const appConfig = {
  appName: "StayNest",
  tagline: "LIVE BETTER.",
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/v1",
  dataSourceMode: (process.env.NEXT_PUBLIC_DATA_SOURCE ?? "mock") as "mock" | "api",
  defaultCurrency: "INR" as const,
  defaultTimezone: "Asia/Kolkata" as const,
  requestTimeoutMs: 12000,
} as const;
