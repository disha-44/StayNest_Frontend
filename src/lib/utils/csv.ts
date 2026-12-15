/**
 * Neutralizes spreadsheet formula injection (CSV/Excel/Sheets) when text cells
 * begin with '=', '+', '-', '@', tab, or carriage return characters.
 */
export function sanitizeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '""';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildCsvContent(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
): string {
  const headerLine = headers.map((h) => sanitizeCsvCell(h)).join(",");
  const dataLines = rows.map((row) =>
    row.map((cell) => sanitizeCsvCell(cell)).join(","),
  );
  return [headerLine, ...dataLines].join("\r\n");
}

export function buildSafeReportFilename(
  reportSlug: string,
  propertyCode: string,
  fromDate: string,
  toDate: string,
): string {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "");
  return `staynest-${clean(reportSlug)}-${clean(propertyCode)}-${clean(fromDate)}-to-${clean(toDate)}.csv`;
}

export function triggerCsvDownload(filename: string, csvText: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const blob = new Blob(["\uFEFF" + csvText], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
