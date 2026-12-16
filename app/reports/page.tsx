"use client";

import { useState, useEffect, useRef } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { PageAction, PageIntro } from "@/components/layout/list-page";
import { ConvertedNote, SalesChart, StatGrid, StatsSkeleton, SummaryCard } from "@/components/dashboard/stats";
import type { Currency } from "@/lib/currency";
import { formatCurrency } from "@/lib/utils";
import { Download, FileText, Banknote, TrendingUp } from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { useToast } from "@/hooks/use-toast";

interface DashboardStats {
  /** The default profile's currency; all sums are in it */
  currency: Currency;
  /** Invoices in the other currency, converted for the sums */
  convertedInvoices: number;
  monthlyChartData: { month: string; total: number }[];
  gstSummary: {
    totalSales: number;
    totalGst: number;
  };
  totalInvoices: number;
  totalSales: number;
  monthlySales: number;
}

export default function ReportsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const reportRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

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

  const handleExportPDF = async () => {
    if (!reportRef.current) return;

    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
      });
      const imgData = canvas.toDataURL("image/png");

      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();

      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = pdfWidth / imgWidth;
      const finalHeight = imgHeight * ratio;

      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, finalHeight);
      pdf.save("reports.pdf");

      toast({
        title: "Success",
        description: "Report downloaded successfully",
      });
    } catch (error) {
      console.error("Error exporting PDF:", error);
      toast({
        title: "Error",
        description: "Failed to export PDF",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <StatsSkeleton />
      </DashboardLayout>
    );
  }

  const gst = stats?.gstSummary;
  const money = (value: number) => formatCurrency(value, stats?.currency);

  return (
    <DashboardLayout
      actions={<PageAction label="Export PDF" icon={Download} onClick={handleExportPDF} />}
    >
      <PageIntro>View analytics and export reports</PageIntro>

      <h2 className="sr-only">Sales Overview</h2>
      {/* Exported as a picture, so the padding here is the margin of the PDF */}
      <div ref={reportRef} className="-m-4 space-y-5 bg-canvas p-4">
        <StatGrid
          stats={[
            { label: "Total Invoices", value: stats?.totalInvoices || 0, icon: FileText },
            { label: "Total Received", value: money(stats?.totalSales || 0), icon: Banknote },
            { label: "Monthly Sales", value: money(stats?.monthlySales || 0), icon: TrendingUp },
          ]}
        />
        <ConvertedNote count={stats?.convertedInvoices} currency={stats?.currency} />
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
          <SalesChart title="Monthly Sales" data={stats?.monthlyChartData || []} currency={stats?.currency} type="bar" />
          <SummaryCard
            title="GST Summary"
            rows={[
              ["Total Sales", money(gst?.totalSales || 0)],
              ["Total GST Collected", money(gst?.totalGst || 0)],
              [
                "GST Percentage",
                `${gst?.totalSales ? ((gst.totalGst / gst.totalSales) * 100).toFixed(2) : 0}%`,
              ],
            ]}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}
