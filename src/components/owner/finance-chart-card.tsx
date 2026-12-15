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
import { BarChart3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/utils/format";
import type { MonthlyFinancePointDto } from "@/modules/finance";

export interface FinanceChartCardProps {
  periodLabel: string;
  data: MonthlyFinancePointDto[];
}

export function FinanceChartCard({ periodLabel, data }: FinanceChartCardProps) {
  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2.5 space-y-0">
        <div>
          <CardTitle>Income vs Paid Expenses</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Owner-recorded receipts vs settled expenses · {periodLabel} (demo ledger)
          </p>
        </div>
        <Badge variant="lilac">{periodLabel}</Badge>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <div className="flex h-[220px] flex-col items-center justify-center rounded-[14px] border border-dashed border-border bg-muted/25 px-4 text-center">
            <BarChart3
              className="h-7 w-7 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="mt-2 text-sm font-semibold text-foreground">
              No recorded income or paid expenses in this period
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Try switching to Last 3 Months or This Year, or record a new payment
              or paid expense.
            </p>
          </div>
        ) : (
          <>
            <div
              className="h-[220px] w-full min-w-0"
              aria-label="Income vs expenses bar chart"
            >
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
                    dataKey="monthLabel"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#5B6074", fontSize: 12 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={54}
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
                    dataKey="income"
                    name="Income Collected"
                    fill="#4138C2"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={26}
                  />
                  <Bar
                    dataKey="expenses"
                    name="Paid Expenses"
                    fill="#24204C"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={26}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-border pt-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#4138C2]" />
                Income Collected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#24204C]" />
                Paid Expenses
              </span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
