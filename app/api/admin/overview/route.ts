import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { indiaMonthStart, requireAdmin } from "@/lib/admin";
import Invoice from "@/models/Invoice";
import User from "@/models/User";
import Plan from "@/models/Plan";
import { defaultPlan, isPaid, monthlyPrice, usersPerPlan } from "@/lib/plans";

export const dynamic = "force-dynamic";

const CHART_MONTHS = 6;

/** Figures across all accounts, for the admin overview. */
export async function GET() {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;

    await connectDB();

    const thisMonth = indiaMonthStart(0);
    const lastMonth = indiaMonthStart(1);
    const chartStart = indiaMonthStart(CHART_MONTHS - 1);

    const [
      totalUsers,
      googleUsers,
      newUsers,
      newUsersLastMonth,
      totalInvoices,
      invoicesThisMonth,
      emailsThisMonth,
      activeUsers,
      signupsByMonth,
      invoicesByMonth,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ googleId: { $exists: true, $ne: null } }),
      User.countDocuments({ createdAt: { $gte: thisMonth } }),
      User.countDocuments({ createdAt: { $gte: lastMonth, $lt: thisMonth } }),
      Invoice.countDocuments(),
      Invoice.countDocuments({ createdAt: { $gte: thisMonth } }),
      // An invoice keeps only its latest send, so a resend counts once
      Invoice.countDocuments({ emailSentAt: { $gte: thisMonth } }),
      Invoice.distinct("userId", { createdAt: { $gte: thisMonth } }).then((ids) => ids.length),
      countByMonth(User, chartStart),
      countByMonth(Invoice, chartStart),
    ]);

    const fallback = await defaultPlan();
    const [allPlans, counts] = await Promise.all([
      Plan.find().sort({ price: 1, createdAt: 1 }).lean(),
      usersPerPlan(String(fallback._id)),
    ]);
    const plans = allPlans
      .map((plan) => ({
        _id: String(plan._id),
        name: plan.name,
        price: plan.price,
        interval: plan.interval,
        isPublic: plan.isPublic,
        users: counts.get(String(plan._id)) ?? 0,
      }))
      // Archived plans nobody is on are not worth a row
      .filter((plan, i) => plan.users > 0 || !allPlans[i].archived);
    const paid = plans.filter(isPaid);

    const chart = Array.from({ length: CHART_MONTHS }, (_, i) => {
      const start = indiaMonthStart(CHART_MONTHS - 1 - i);
      const key = monthKey(start);
      return {
        month: start.toLocaleString("en-IN", { month: "short", timeZone: "Asia/Kolkata" }),
        signups: signupsByMonth.get(key) ?? 0,
        invoices: invoicesByMonth.get(key) ?? 0,
      };
    });

    return NextResponse.json({
      users: {
        total: totalUsers,
        google: googleUsers,
        password: totalUsers - googleUsers,
        newThisMonth: newUsers,
        newLastMonth: newUsersLastMonth,
        activeThisMonth: activeUsers,
      },
      invoices: {
        total: totalInvoices,
        thisMonth: invoicesThisMonth,
        emailsThisMonth,
      },
      chart,
      plans,
      paidUsers: paid.reduce((sum, plan) => sum + plan.users, 0),
      customUsers: plans.filter((plan) => !plan.isPublic).reduce((sum, plan) => sum + plan.users, 0),
      // What paid accounts are on, not money received: payments are not connected yet
      planValuePerMonth: paid.reduce((sum, plan) => sum + monthlyPrice(plan) * plan.users, 0),
    });
  } catch (error: unknown) {
    console.error("Admin overview error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/** "2026-12" for the Indian month a date falls in. */
function monthKey(date: Date) {
  const india = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  return `${india.getUTCFullYear()}-${String(india.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Records created per Indian month since a date, keyed like monthKey. */
async function countByMonth(
  model: typeof User | typeof Invoice,
  since: Date
): Promise<Map<string, number>> {
  const rows: { _id: string; count: number }[] = await (model as typeof User).aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: "Asia/Kolkata" } },
        count: { $sum: 1 },
      },
    },
  ]);
  return new Map(rows.map((row) => [row._id, row.count]));
}
