import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Invoice from "@/models/Invoice";
import Seller from "@/models/Seller";
import { toCurrency } from "@/lib/currency";
import { getExchangeRate } from "@/lib/exchange-rate";
import { financialYear } from "@/lib/invoice-number";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

const INDIA_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const userId = new mongoose.Types.ObjectId(session.user.id);

    // Drafts were never sent and cancelled invoices were taken back: neither is a sale
    const isSale = { status: { $nin: ["draft", "cancelled"] } };

    // Everything is added up in the currency of the default profile. Invoices in
    // the other currency are converted at the rate they were saved with.
    const seller = await Seller.findOne({ userId }).sort({ isDefault: -1, createdAt: -1 });
    const currency = toCurrency(seller?.currency);
    const isOther =
      currency === "INR" ? { currency: "USD" } : { currency: { $ne: "USD" } };
    const convertedInvoices = await Invoice.countDocuments({ userId, ...isSale, ...isOther });
    const needsRate = await Invoice.exists({ userId, ...isOther, exchangeRate: null });
    const currentRate = needsRate ? (await getExchangeRate())?.usdToInr ?? null : null;
    const inCurrency = (amount: unknown) => {
      const rate = { $ifNull: ["$exchangeRate", currentRate] };
      const isSame = { $eq: [{ $ifNull: ["$currency", "INR"] }, currency] };
      return {
        $cond: [isSame, amount, { [currency === "INR" ? "$multiply" : "$divide"]: [amount, rate] }],
      };
    };

    // Total invoices
    const totalInvoices = await Invoice.countDocuments({
      userId: session.user.id,
    });

    // Money received: the recorded payments, or all of an invoice marked as paid.
    // Payments for invoices that were cancelled later are not counted.
    const totalSalesResult = await Invoice.aggregate([
      {
        $match: {
          userId: userId,
          status: { $ne: "cancelled" },
        },
      },
      {
        $group: {
          _id: null,
          total: {
            $sum: {
              ...inCurrency({
                $cond: [{ $eq: ["$status", "paid"] }, "$grandTotal", { $sum: "$payments.amount" }],
              }),
            },
          },
        },
      },
    ]);
    const totalSales = totalSalesResult[0]?.total || 0;

    // Sales and GST per month of the invoice date, in Indian time like the invoice numbers
    const months = await Invoice.aggregate<{ _id: string; sales: number; gst: number }>([
      { $match: { userId, ...isSale } },
      {
        $group: {
          _id: { $dateToString: { date: "$invoiceDate", format: "%Y-%m", timezone: "+05:30" } },
          sales: { $sum: inCurrency("$grandTotal") },
          gst: { $sum: inCurrency("$totalGst") },
        },
      },
    ]);
    const thisYear = financialYear();
    const inThisYear = months.filter(({ _id }) => financialYear(`${_id}-15`) === thisYear);
    const sumOf = (key: "sales" | "gst") => inThisYear.reduce((sum, month) => sum + month[key], 0);

    // The last 6 months; the last one is the current month
    const india = new Date(Date.now() + INDIA_OFFSET_MS);
    const monthlyChartData = Array.from({ length: 6 }, (_, i) => {
      const month = new Date(Date.UTC(india.getUTCFullYear(), india.getUTCMonth() - 5 + i, 1));
      const key = month.toISOString().slice(0, 7);
      return {
        month: month.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
        total: months.find(({ _id }) => _id === key)?.sales || 0,
      };
    });

    // Last 5 invoices
    const lastInvoices = await Invoice.find({ userId: session.user.id })
      .sort({ invoiceDate: -1 })
      .limit(5)
      .select("invoiceNumber customerName grandTotal currency status invoiceDate");

    return NextResponse.json(
      {
        currency,
        convertedInvoices,
        totalInvoices,
        totalSales,
        monthlySales: monthlyChartData[5].total,
        gstSummary: {
          year: thisYear,
          totalGst: sumOf("gst"),
          totalSales: sumOf("sales"),
        },
        monthlyChartData,
        lastInvoices,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Get dashboard stats error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

