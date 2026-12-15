"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface ReportChartSeriesConfig {
  dataKey: string;
  name: string;
  color: string;
}

export interface ReportBarChartCardProps {
  title: string;
  subtitle: string;
  badgeLabel: string;
  ariaLabel: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any[];
  xKey: string;
  series: ReportChartSeriesConfig[];
  emptyTitle?: string;
  emptyHint?: string;
  valueFormatter?: (value: number) => string;
}

function ChartEmpty({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex h-[220px] flex-col items-center justify-center rounded-[14px] border border-dashed border-[#E4E3EA] bg-[#F7F6F2]/60 px-4 text-center">
      <BarChart3 className="h-7 w-7 text-[#5B6074]" aria-hidden="true" />
      <p className="mt-2 text-sm font-semibold text-[#191B32]">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-[#5B6074]">{hint}</p>
    </div>
  );
}

export function ReportBarChartCard({
  title,
  subtitle,
  badgeLabel,
  ariaLabel,
  data,
  xKey,
  series,
  emptyTitle = "No records for this view",
  emptyHint = "Switch reporting period or property to view activity.",
  valueFormatter,
}: ReportBarChartCardProps) {
  return (
    <Card className="border-[#E4E3EA]">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <div>
          <CardTitle className="text-base">{title}</CardTitle>
          <p className="mt-0.5 text-xs text-[#5B6074]">{subtitle}</p>
        </div>
        <Badge variant="lilac">{badgeLabel}</Badge>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <ChartEmpty title={emptyTitle} hint={emptyHint} />
        ) : (
          <>
            <div className="h-[220px] w-full min-w-0" aria-label={ariaLabel}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E4E3EA"
                  />
                  <XAxis
                    dataKey={xKey}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#5B6074", fontSize: 11 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    width={46}
                    tick={{ fill: "#5B6074", fontSize: 11 }}
                    tickFormatter={(val: number) =>
                      valueFormatter ? valueFormatter(val) : String(val)
                    }
                  />
                  <Tooltip
                    cursor={{ fill: "#F0EFF5" }}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E4E3EA",
                      backgroundColor: "#FFFFFF",
                      fontSize: "12px",
                    }}
                    formatter={(val) =>
                      valueFormatter
                        ? valueFormatter(Number(val ?? 0))
                        : String(val ?? 0)
                    }
                  />
                  {series.map((s) => (
                    <Bar
                      key={s.dataKey}
                      dataKey={s.dataKey}
                      name={s.name}
                      fill={s.color}
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-[#5B6074]">
              {series.map((s) => (
                <span key={s.dataKey} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-xs"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.name}
                </span>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function ReportLineChartCard({
  title,
  subtitle,
  badgeLabel,
  ariaLabel,
  data,
  xKey,
  series,
  emptyTitle = "No dated trend points in this period",
  emptyHint = "Select Last 30 days or This month to view chronological trends.",
}: Omit<ReportBarChartCardProps, "valueFormatter">) {
  return (
    <Card className="border-[#E4E3EA]">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <div>
          <CardTitle className="text-base">{title}</CardTitle>
          <p className="mt-0.5 text-xs text-[#5B6074]">{subtitle}</p>
        </div>
        <Badge variant="lilac">{badgeLabel}</Badge>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <ChartEmpty title={emptyTitle} hint={emptyHint} />
        ) : (
          <>
            <div className="h-[220px] w-full min-w-0" aria-label={ariaLabel}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={data}
                  margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E4E3EA"
                  />
                  <XAxis
                    dataKey={xKey}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#5B6074", fontSize: 11 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    width={36}
                    tick={{ fill: "#5B6074", fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E4E3EA",
                      backgroundColor: "#FFFFFF",
                      fontSize: "12px",
                    }}
                  />
                  {series.map((s) => (
                    <Line
                      key={s.dataKey}
                      type="monotone"
                      dataKey={s.dataKey}
                      name={s.name}
                      stroke={s.color}
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-[#5B6074]">
              {series.map((s) => (
                <span key={s.dataKey} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.name}
                </span>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

const DONUT_COLORS = [
  "#4138C2",
  "#10B981",
  "#F59E0B",
  "#24204C",
  "#6E67D6",
  "#EF4444",
];

export interface ReportDonutSlice {
  label: string;
  value: number;
  color?: string;
}

export function ReportDonutChartCard({
  title,
  subtitle,
  badgeLabel,
  ariaLabel,
  slices,
  emptyTitle = "No distribution records available",
  emptyHint = "Adjust reporting filters to inspect status breakdowns.",
}: {
  title: string;
  subtitle: string;
  badgeLabel: string;
  ariaLabel: string;
  slices: ReportDonutSlice[];
  emptyTitle?: string;
  emptyHint?: string;
}) {
  const nonZero = slices.filter((s) => s.value > 0);
  const total = nonZero.reduce((sum, s) => sum + s.value, 0);

  return (
    <Card className="border-[#E4E3EA]">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <div>
          <CardTitle className="text-base">{title}</CardTitle>
          <p className="mt-0.5 text-xs text-[#5B6074]">{subtitle}</p>
        </div>
        <Badge variant="lilac">{badgeLabel}</Badge>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <ChartEmpty title={emptyTitle} hint={emptyHint} />
        ) : (
          <div className="grid items-center gap-4 sm:grid-cols-2">
            <div className="h-[190px] w-full min-w-0" aria-label={ariaLabel}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={nonZero}
                    dataKey="value"
                    nameKey="label"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={2}
                  >
                    {nonZero.map((entry, idx) => (
                      <Cell
                        key={entry.label}
                        fill={
                          entry.color ??
                          DONUT_COLORS[idx % DONUT_COLORS.length]
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E4E3EA",
                      backgroundColor: "#FFFFFF",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="space-y-2 text-xs">
              {nonZero.map((entry, idx) => {
                const pct = Math.round((entry.value / total) * 100);
                const swatch =
                  entry.color ?? DONUT_COLORS[idx % DONUT_COLORS.length];
                return (
                  <li
                    key={entry.label}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-2 text-[#191B32]">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: swatch }}
                      />
                      {entry.label}
                    </span>
                    <span className="font-semibold text-[#191B32]">
                      {entry.value} ({pct}%)
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
