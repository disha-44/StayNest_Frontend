import { appConfig } from "@/lib/config/env";

export function formatMoney(
  amount: number,
  currency: string = appConfig.defaultCurrency,
  options?: { maximumFractionDigits?: number; minimumFractionDigits?: number },
): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: options?.minimumFractionDigits,
    maximumFractionDigits: options?.maximumFractionDigits ?? 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatWholeMoney(
  amount: number,
  currency: string = appConfig.defaultCurrency,
): string {
  return formatMoney(amount, currency, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

export function formatDateLabel(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const trimmed = isoDate.trim();
  const pureDateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  let parsed: Date;

  if (pureDateMatch) {
    const year = Number(pureDateMatch[1]);
    const month = Number(pureDateMatch[2]);
    const day = Number(pureDateMatch[3]);
    parsed = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month - 1 ||
      parsed.getUTCDate() !== day
    ) {
      return "—";
    }
  } else {
    parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return "—";
  }

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: appConfig.defaultTimezone,
  });
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function sanitizeCsvCell(value: unknown): string {
  const text = String(value ?? "");
  const formulaSafe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${formulaSafe.replaceAll('"', '""')}"`;
}
