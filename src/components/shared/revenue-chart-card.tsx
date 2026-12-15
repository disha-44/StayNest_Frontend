"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/utils/format";
import type { MonthlyRevenuePointDto } from "@/types/entities";

export interface RevenueChartCardProps {
  title?: string;
  subtitle?: string;
  data: MonthlyRevenuePointDto[];
}

export function RevenueChartCard({
  title = "Rent collection trend",
  subtitle = "Billed vs collected (INR)",
  data,
}: RevenueChartCardProps) {
  const latest = data[data.length - 1];

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2.5 space-y-0">
        <div>
          <CardTitle>{title}</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
        </div>
        {latest && (
          <Badge variant="lilac" className="staynest-money">
            {latest.month} collected: {formatMoney(latest.collected)}
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        <div className="h-[220px] w-full" aria-label="Monthly rent collection chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E4E3EA" />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#5B6074", fontSize: 12 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={52}
                tick={{ fill: "#5B6074", fontSize: 11 }}
                tickFormatter={(val: number) => `₹${Math.round(val / 1000)}k`}
              />
              <Tooltip
                cursor={{ fill: "#F0EFF5" }}
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #E4E3EA",
                  backgroundColor: "#FFFFFF",
                  fontSize: "12px",
                }}
                formatter={(value) => formatMoney(Number(value ?? 0))}
              />
              <Bar
                dataKey="billed"
                name="Billed"
                fill="#EEECFF"
                radius={[6, 6, 0, 0]}
                maxBarSize={24}
              />
              <Bar
                dataKey="collected"
                name="Collected"
                fill="#4138C2"
                radius={[6, 6, 0, 0]}
                maxBarSize={24}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Accessible tabular fallback summary for screen readers and quick scan */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-secondary border border-border" />
              Billed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-primary" />
              Collected
            </span>
          </div>
          {latest && (
            <span className="staynest-money font-medium text-foreground">
              Collection rate:{" "}
              {latest.billed > 0
                ? `${Math.round((latest.collected / latest.billed) * 100)}%`
                : "0%"}{" "}
              <span className="font-normal text-muted-foreground">(demo)</span>
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
