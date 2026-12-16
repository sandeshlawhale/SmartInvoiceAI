import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Invoice from "@/models/Invoice";
import Seller from "@/models/Seller";
import { toCurrency } from "@/lib/currency";
import { getExchangeRate } from "@/lib/exchange-rate";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const userId = new mongoose.Types.ObjectId(session.user.id);

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    // Everything is added up in the currency of the default profile. Invoices in
    // the other currency are converted at the rate they were saved with.
    const seller = await Seller.findOne({ userId }).sort({ isDefault: -1, createdAt: -1 });
    const currency = toCurrency(seller?.currency);
    const isOther =
      currency === "INR" ? { currency: "USD" } : { currency: { $ne: "USD" } };
    const convertedInvoices = await Invoice.countDocuments({ userId, ...isOther });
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

    // Monthly sales
    const monthlySalesResult = await Invoice.aggregate([
      {
        $match: {
          userId: userId,
          invoiceDate: { $gte: startOfMonth },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: inCurrency("$grandTotal") },
        },
      },
    ]);
    const monthlySales = monthlySalesResult[0]?.total || 0;

    // GST summary
    const gstSummary = await Invoice.aggregate([
      {
        $match: {
          userId: userId,
          invoiceDate: { $gte: startOfYear },
        },
      },
      {
        $group: {
          _id: null,
          totalGst: { $sum: inCurrency("$totalGst") },
          totalSales: { $sum: inCurrency("$grandTotal") },
        },
      },
    ]);

    // Monthly chart data (last 6 months)
    const monthlyChartData = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);

      const monthData = await Invoice.aggregate([
        {
          $match: {
            userId: userId,
            invoiceDate: { $gte: monthStart, $lte: monthEnd },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: inCurrency("$grandTotal") },
          },
        },
      ]);

      monthlyChartData.push({
        month: monthStart.toLocaleDateString("en-US", { month: "short" }),
        total: monthData[0]?.total || 0,
      });
    }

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
        monthlySales,
        gstSummary: {
          totalGst: gstSummary[0]?.totalGst || 0,
          totalSales: gstSummary[0]?.totalSales || 0,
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

