"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { StatGrid, StatsSkeleton, SummaryCard } from "@/components/dashboard/stats";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { PlanBadge } from "@/components/admin/plan-badge";
import { formatPrice } from "@/components/admin/plan-types";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";
import { Activity, FileText, UserPlus, Users } from "lucide-react";

interface Overview {
  users: {
    total: number;
    google: number;
    password: number;
    newThisMonth: number;
    newLastMonth: number;
    activeThisMonth: number;
  };
  invoices: { total: number; thisMonth: number; emailsThisMonth: number };
  chart: { month: string; signups: number; invoices: number }[];
  plans: { _id: string; name: string; price: number; interval: "month" | "year"; isPublic: boolean; users: number }[];
  paidUsers: number;
  customUsers: number;
  planValuePerMonth: number;
}

const tick = { fontSize: 12, fill: "hsl(var(--muted-foreground))" };

export default function AdminOverviewPage() {
  const [data, setData] = useState<Overview | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetch("/api/admin/overview")
      .then(async (response) => {
        if (!response.ok) throw new Error("Failed to load the overview");
        setData(await response.json());
      })
      .catch((error) => {
        console.error(error);
        toast({
          title: "Error",
          description: "Could not load the overview. Please try again.",
          variant: "destructive",
        });
      });
  }, [toast]);

  if (!data) {
    return (
      <DashboardLayout>
        <StatsSkeleton />
      </DashboardLayout>
    );
  }

  const { users, invoices, chart, plans } = data;

  return (
    <DashboardLayout>
      <div className="space-y-5">
        <StatGrid
          stats={[
            { label: "Total Users", value: users.total, icon: Users },
            { label: "New This Month", value: users.newThisMonth, icon: UserPlus },
            { label: "Active This Month", value: users.activeThisMonth, icon: Activity },
            { label: "Invoices This Month", value: invoices.thisMonth, icon: FileText },
          ]}
        />

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <CardTitle>Sign-ups and Invoices</CardTitle>
              <div className="flex items-center gap-4 text-[13px] text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
                  Sign-ups
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-primary/35" />
                  Invoices
                </span>
                <span>Last 6 months</span>
              </div>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chart} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} tick={tick} />
                  <YAxis width={40} tickLine={false} axisLine={false} allowDecimals={false} tick={tick} />
                  <Tooltip
                    isAnimationActive={false}
                    cursor={{ fill: "hsl(var(--muted))" }}
                    content={({ active, payload, label }) =>
                      active && payload?.length ? (
                        <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg">
                          <p className="mb-1 font-semibold">{label}</p>
                          {payload.map((entry) => (
                            <p key={entry.name} className="tabular-nums text-muted-foreground">
                              {entry.name}: <span className="font-semibold text-foreground">{entry.value}</span>
                            </p>
                          ))}
                        </div>
                      ) : null
                    }
                  />
                  <Bar dataKey="signups" name="Sign-ups" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="invoices" name="Invoices" fill="hsl(var(--primary) / 0.35)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="space-y-5">
            <SummaryCard
              title="Accounts"
              rows={[
                ["Sign in with Google", String(users.google)],
                ["Password only", String(users.password)],
                ["New last month", String(users.newLastMonth)],
              ]}
            />
            <SummaryCard
              title="Usage"
              rows={[
                ["Invoices this month", String(invoices.thisMonth)],
                ["Emails sent this month", String(invoices.emailsThisMonth)],
                ["Invoices all time", String(invoices.total)],
              ]}
            />
          </div>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Accounts by Plan</CardTitle>
              <Link href="/admin/plans" className="text-[13px] font-medium text-link hover:underline">
                Manage plans
              </Link>
            </CardHeader>
            <CardContent className="pb-2 pt-1">
              <ul className="divide-y">
                {plans.map((plan) => (
                  <li key={plan._id} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-1.5 font-medium">
                        {plan.name}
                        {!plan.isPublic && <PlanBadge>Custom</PlanBadge>}
                      </span>
                      <span className="block text-[13px] text-muted-foreground">{formatPrice(plan)}</span>
                    </span>
                    <span className="font-semibold tabular-nums">
                      {plan.users} {plan.users === 1 ? "account" : "accounts"}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
          <SummaryCard
            title="Paid Plans"
            rows={[
              ["Accounts on paid plans", String(data.paidUsers)],
              ["Accounts on custom plans", String(data.customUsers)],
              ["Plan value per month", formatCurrency(data.planValuePerMonth)],
            ]}
          />
        </div>
        <p className="text-[13px] text-muted-foreground">
          Plan value is what paid accounts are on, not money received. Revenue and profit show up
          once payments are connected.
        </p>
      </div>
    </DashboardLayout>
  );
}
