"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Currency } from "@/lib/currency";
import { cn, formatCurrency } from "@/lib/utils";

interface StatGridProps {
  stats: { label: string; value: React.ReactNode; icon: React.ElementType }[];
}

/** Key figures side by side in one card. */
export function StatGrid({ stats }: StatGridProps) {
  return (
    <Card className="overflow-hidden">
      {/* The 1px gaps show the border colour, which draws the dividing lines */}
      <dl
        className={cn(
          "grid gap-px bg-border",
          stats.length === 3 ? "sm:grid-cols-3" : "grid-cols-2 xl:grid-cols-4"
        )}
      >
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="min-w-0 bg-card px-4 py-4 sm:px-5">
            <dt className="flex items-center justify-between gap-2 text-[13px] font-medium text-muted-foreground">
              {label}
              <Icon className="h-4 w-4 shrink-0" />
            </dt>
            <dd className="mt-1.5 text-lg font-semibold tabular-nums tracking-tight sm:text-2xl">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

export function SummaryCard({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="pb-2 pt-1">
        <dl className="divide-y">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

/** Says that the sums contain invoices in another currency. */
export function ConvertedNote({ count = 0, currency }: { count?: number; currency?: Currency }) {
  if (count === 0) return null;
  const [own, other] = currency === "USD" ? ["dollars", "rupee"] : ["rupees", "dollar"];
  return (
    <p className="text-[13px] text-muted-foreground">
      Totals are in {own}. {count} {other} {count === 1 ? "invoice is" : "invoices are"} converted at the
      exchange rate saved with {count === 1 ? "it" : "them"}.
    </p>
  );
}

const shortMoney = (currency: Currency) => (value: number) => {
  const symbol = currency === "USD" ? "$" : "₹";
  return value >= 1000
    ? `${symbol}${Number((value / 1000).toFixed(1))}k`
    : `${symbol}${Number(value.toFixed(2))}`;
};

const tick = { fontSize: 12, fill: "hsl(var(--muted-foreground))" };

interface SalesChartProps {
  title: string;
  data: { month: string; total: number }[];
  type: "line" | "bar";
  currency?: Currency;
}

export function SalesChart({ title, data, type, currency = "INR" }: SalesChartProps) {
  const isLine = type === "line";
  const Chart = isLine ? LineChart : BarChart;
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>{title}</CardTitle>
        <span className="text-[13px] text-muted-foreground">Last 6 months</span>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <Chart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              padding={isLine ? { left: 24, right: 24 } : undefined}
              tick={tick}
            />
            <YAxis
              width={56}
              tickLine={false}
              axisLine={false}
              tickFormatter={shortMoney(currency)}
              tick={tick}
            />
            <Tooltip
              isAnimationActive={false}
              cursor={isLine ? { stroke: "hsl(var(--input))" } : { fill: "hsl(var(--muted))" }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg">
                    <p className="text-sm font-semibold tabular-nums">
                      {formatCurrency(Number(payload[0].value), currency)}
                    </p>
                    <p className="text-muted-foreground">Sales, {label}</p>
                  </div>
                ) : null
              }
            />
            {isLine ? (
              <Line
                dataKey="total"
                name="Sales"
                type="linear"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={{ r: 5, fill: "hsl(var(--primary))", stroke: "hsl(var(--card))", strokeWidth: 2 }}
                activeDot={{ r: 6 }}
                isAnimationActive={false}
              />
            ) : (
              <Bar
                dataKey="total"
                name="Sales"
                fill="hsl(var(--primary))"
                radius={[4, 4, 0, 0]}
                maxBarSize={40}
                isAnimationActive={false}
              />
            )}
          </Chart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function StatsSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-5">
      <Skeleton className="h-5 w-64" />
      <Card className="p-5">
        <Skeleton className="h-14 w-full" />
      </Card>
      <Card className="p-5">
        <Skeleton className="h-[300px] w-full" />
      </Card>
    </div>
  );
}
