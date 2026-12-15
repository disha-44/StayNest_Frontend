import {
  getTodayIsoDate,
  isValidCalendarIsoDate,
} from "@/lib/validations/public-search";
import type { ReportPeriodKey } from "@/types/entities";

export const REPORT_PERIOD_OPTIONS: { key: ReportPeriodKey; label: string }[] =
  [
    { key: "TODAY", label: "Today" },
    { key: "LAST_7_DAYS", label: "Last 7 days" },
    { key: "LAST_30_DAYS", label: "Last 30 days" },
    { key: "THIS_MONTH", label: "This month" },
    { key: "PREVIOUS_MONTH", label: "Previous month" },
    { key: "CUSTOM", label: "Custom date range" },
  ];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function addDaysIso(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + deltaDays));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

function lastDayOfMonthIso(year: number, monthIndex0: number): string {
  const dt = new Date(Date.UTC(year, monthIndex0 + 1, 0));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export type ResolvedReportRangeResult =
  | {
      ok: true;
      key: ReportPeriodKey;
      label: string;
      fromDate: string;
      toDate: string;
    }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string[]>;
    };

export function resolveReportDateRange(
  period: ReportPeriodKey = "THIS_MONTH",
  customDateFrom?: string,
  customDateTo?: string,
  referenceTodayIso?: string,
): ResolvedReportRangeResult {
  const todayIso = referenceTodayIso || getTodayIsoDate();
  const [yStr, mStr] = todayIso.split("-");
  const year = Number(yStr) || 2026;
  const monthIdx = (Number(mStr) || 12) - 1;

  if (period === "TODAY") {
    return {
      ok: true,
      key: "TODAY",
      label: `Today (${todayIso})`,
      fromDate: todayIso,
      toDate: todayIso,
    };
  }

  if (period === "LAST_7_DAYS") {
    const fromDate = addDaysIso(todayIso, -6);
    return {
      ok: true,
      key: "LAST_7_DAYS",
      label: `Last 7 days (${fromDate} to ${todayIso})`,
      fromDate,
      toDate: todayIso,
    };
  }

  if (period === "LAST_30_DAYS") {
    const fromDate = addDaysIso(todayIso, -29);
    return {
      ok: true,
      key: "LAST_30_DAYS",
      label: `Last 30 days (${fromDate} to ${todayIso})`,
      fromDate,
      toDate: todayIso,
    };
  }

  if (period === "PREVIOUS_MONTH") {
    const prevDt = new Date(Date.UTC(year, monthIdx - 1, 1));
    const py = prevDt.getUTCFullYear();
    const pm = prevDt.getUTCMonth();
    const fromDate = `${py}-${pad2(pm + 1)}-01`;
    const toDate = lastDayOfMonthIso(py, pm);
    const monthName = prevDt.toLocaleString("en-US", {
      month: "short",
      timeZone: "UTC",
    });
    return {
      ok: true,
      key: "PREVIOUS_MONTH",
      label: `${monthName} ${py}`,
      fromDate,
      toDate,
    };
  }

  if (period === "CUSTOM") {
    const cleanFrom = customDateFrom?.trim() ?? "";
    const cleanTo = customDateTo?.trim() ?? "";
    if (!cleanFrom || !isValidCalendarIsoDate(cleanFrom)) {
      return {
        ok: false,
        error: "Enter a valid custom start date (YYYY-MM-DD).",
        fieldErrors: {
          customDateFrom: ["Enter a valid start date."],
        },
      };
    }
    if (!cleanTo || !isValidCalendarIsoDate(cleanTo)) {
      return {
        ok: false,
        error: "Enter a valid custom end date (YYYY-MM-DD).",
        fieldErrors: {
          customDateTo: ["Enter a valid end date."],
        },
      };
    }
    if (cleanTo < cleanFrom) {
      return {
        ok: false,
        error: "Custom end date cannot be earlier than start date.",
        fieldErrors: {
          customDateTo: ["End date must be on or after the start date."],
        },
      };
    }
    return {
      ok: true,
      key: "CUSTOM",
      label: `${cleanFrom} to ${cleanTo}`,
      fromDate: cleanFrom,
      toDate: cleanTo,
    };
  }

  const curDt = new Date(Date.UTC(year, monthIdx, 1));
  const monthName = curDt.toLocaleString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
  return {
    ok: true,
    key: "THIS_MONTH",
    label: `${monthName} ${year}`,
    fromDate: `${year}-${pad2(monthIdx + 1)}-01`,
    toDate: lastDayOfMonthIso(year, monthIdx),
  };
}
