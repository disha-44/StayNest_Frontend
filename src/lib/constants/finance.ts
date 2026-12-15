import { getTodayIsoDate, isValidCalendarIsoDate } from "@/lib/validations/public-search";
import type { FinanceReportingPeriod } from "@/types/entities";

export interface ResolvedReportingPeriod {
  key: FinanceReportingPeriod;
  label: string;
  fromDate: string;
  toDate: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function lastDayOfMonthIso(year: number, monthIndex0: number): string {
  const dt = new Date(Date.UTC(year, monthIndex0 + 1, 0));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export function resolveReportingPeriodRange(
  period: FinanceReportingPeriod = "THIS_MONTH",
  customDateFrom?: string,
  customDateTo?: string,
  referenceTodayIso?: string,
): ResolvedReportingPeriod {
  const todayIso = referenceTodayIso || getTodayIsoDate();
  const [yStr, mStr] = todayIso.split("-");
  const year = Number(yStr) || 2026;
  const monthIdx = (Number(mStr) || 12) - 1;

  if (period === "LAST_MONTH") {
    const dt = new Date(Date.UTC(year, monthIdx - 1, 1));
    const ly = dt.getUTCFullYear();
    const lm = dt.getUTCMonth();
    const fromDate = `${ly}-${pad2(lm + 1)}-01`;
    const toDate = lastDayOfMonthIso(ly, lm);
    const monthName = dt.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
    return {
      key: "LAST_MONTH",
      label: `${monthName} ${ly}`,
      fromDate,
      toDate,
    };
  }

  if (period === "LAST_3_MONTHS") {
    const startDt = new Date(Date.UTC(year, monthIdx - 2, 1));
    const sy = startDt.getUTCFullYear();
    const sm = startDt.getUTCMonth();
    return {
      key: "LAST_3_MONTHS",
      label: "Last 3 months",
      fromDate: `${sy}-${pad2(sm + 1)}-01`,
      toDate: lastDayOfMonthIso(year, monthIdx),
    };
  }

  if (period === "THIS_YEAR") {
    return {
      key: "THIS_YEAR",
      label: `Year ${year}`,
      fromDate: `${year}-01-01`,
      toDate: `${year}-12-31`,
    };
  }

  if (period === "CUSTOM") {
    const cleanFrom =
      customDateFrom && isValidCalendarIsoDate(customDateFrom)
        ? customDateFrom
        : `${year}-${pad2(monthIdx + 1)}-01`;
    const cleanTo =
      customDateTo && isValidCalendarIsoDate(customDateTo)
        ? customDateTo
        : todayIso;
    const fromDate = cleanFrom <= cleanTo ? cleanFrom : cleanTo;
    const toDate = cleanFrom <= cleanTo ? cleanTo : cleanFrom;
    return {
      key: "CUSTOM",
      label: `${fromDate} to ${toDate}`,
      fromDate,
      toDate,
    };
  }

  const dt = new Date(Date.UTC(year, monthIdx, 1));
  const monthName = dt.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
  return {
    key: "THIS_MONTH",
    label: `${monthName} ${year}`,
    fromDate: `${year}-${pad2(monthIdx + 1)}-01`,
    toDate: lastDayOfMonthIso(year, monthIdx),
  };
}
