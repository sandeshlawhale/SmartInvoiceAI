"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { EmptyRow, ListCard, PageIntro } from "@/components/layout/list-page";
import { SalesChart, StatGrid, StatsSkeleton, SummaryCard } from "@/components/dashboard/stats";
import { CreateInvoiceButton } from "@/components/invoice/create-invoice-button";
import { StatusBadge } from "@/components/invoice/status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { FileText, IndianRupee, TrendingUp, Receipt } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface DashboardStats {
  totalInvoices: number;
  totalSales: number;
  monthlySales: number;
  gstSummary: {
    totalGst: number;
    totalSales: number;
  };
  monthlyChartData: Array<{
    month: string;
    total: number;
  }>;
  lastInvoices: Array<{
    _id: string;
    invoiceNumber: string;
    customerName: string;
    grandTotal: number;
    status: string;
    invoiceDate: string;
  }>;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch("/api/dashboard/stats");
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout actions={<CreateInvoiceButton />}>
        <StatsSkeleton />
      </DashboardLayout>
    );
  }

  const gst = stats?.gstSummary;

  return (
    <DashboardLayout actions={<CreateInvoiceButton />}>
      <PageIntro>Overview of your invoice management</PageIntro>
      <div className="space-y-5">
        <StatGrid
          stats={[
            { label: "Total Invoices", value: stats?.totalInvoices || 0, icon: FileText },
            { label: "Total Received", value: formatCurrency(stats?.totalSales || 0), icon: IndianRupee },
            { label: "Monthly Sales", value: formatCurrency(stats?.monthlySales || 0), icon: TrendingUp },
            { label: "Total GST", value: formatCurrency(gst?.totalGst || 0), icon: Receipt },
          ]}
        />

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
          <SalesChart title="Monthly Sales Trend" data={stats?.monthlyChartData || []} type="line" />
          <SummaryCard
            title="GST Summary (This Year)"
            rows={[
              ["Total Sales", formatCurrency(gst?.totalSales || 0)],
              ["Total GST Collected", formatCurrency(gst?.totalGst || 0)],
            ]}
          />
        </div>

        <ListCard
          title="Recent Invoices"
          aside={
            <Link href="/invoice" className="font-medium text-link hover:underline">
              View all
            </Link>
          }
        >
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Invoice #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats?.lastInvoices && stats.lastInvoices.length > 0 ? (
                stats.lastInvoices.map((invoice) => (
                  <TableRow key={invoice._id}>
                    <TableCell className="whitespace-nowrap font-semibold">
                      {invoice.invoiceNumber}
                    </TableCell>
                    <TableCell className="min-w-[160px]">{invoice.customerName}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDate(invoice.invoiceDate)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                      {formatCurrency(invoice.grandTotal)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={invoice.status} />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <EmptyRow colSpan={5} title="No invoices yet">
                  Create your first invoice and it will show up here.
                </EmptyRow>
              )}
            </TableBody>
          </Table>
        </ListCard>
      </div>
    </DashboardLayout>
  );
}
