import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { indiaMonthStart, requireAdmin } from "@/lib/admin";
import { isAdmin } from "@/lib/admin-emails";
import Invoice from "@/models/Invoice";
import User from "@/models/User";
import Plan from "@/models/Plan";
import mongoose from "mongoose";
import { activePassPlans, defaultPlan } from "@/lib/plans";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

/**
 * One page of all accounts, newest first, with how much each one uses the app.
 * Only counts: the contents of their invoices stay private.
 */
export async function GET(request: NextRequest) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;

    await connectDB();

    const params = new URL(request.url).searchParams;
    const term = params.get("search")?.trim();
    const query = term
      ? {
          $or: ["name", "email"].map((field) => ({
            // Typed text, not a pattern
            [field]: { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" },
          })),
        }
      : {};

    const total = await User.countDocuments(query);
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const requested = Math.floor(Number(params.get("page")));
    const page = Math.min(requested >= 1 ? requested : 1, totalPages);

    const users = await User.find(query)
      .select("name email googleId password emailVerified createdAt planId planAssignedAt planNote")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean();

    const thisMonth = indiaMonthStart(0);
    const usage: {
      _id: unknown;
      invoices: number;
      invoicesThisMonth: number;
      emailsThisMonth: number;
      lastInvoiceAt: Date;
    }[] = await Invoice.aggregate([
      { $match: { userId: { $in: users.map((user) => user._id) } } },
      {
        $group: {
          _id: "$userId",
          invoices: { $sum: 1 },
          invoicesThisMonth: { $sum: { $cond: [{ $gte: ["$createdAt", thisMonth] }, 1, 0] } },
          emailsThisMonth: { $sum: { $cond: [{ $gte: ["$emailSentAt", thisMonth] }, 1, 0] } },
          lastInvoiceAt: { $max: "$createdAt" },
        },
      },
    ]);
    const usageOf = new Map(usage.map((row) => [String(row._id), row]));

    const fallback = await defaultPlan();
    const passes = await activePassPlans(users.map((user) => user._id as mongoose.Types.ObjectId));
    const plans = await Plan.find({
      _id: { $in: [...users.map((user) => user.planId).filter(Boolean), ...[...passes.values()].map((p) => p.planId)] },
    })
      .select("name price isPublic")
      .lean();
    const planOf = new Map(plans.map((plan) => [String(plan._id), plan]));

    const items = users.map((user) => {
      const used = usageOf.get(String(user._id));
      return {
        _id: String(user._id),
        name: user.name,
        email: user.email,
        signIn: user.googleId ? (user.password ? "both" : "google") : "password",
        verified: user.emailVerified === true,
        isAdmin: isAdmin({ email: user.email, verified: user.emailVerified }),
        createdAt: user.createdAt,
        plan: (() => {
          const pass = passes.get(String(user._id));
          const plan =
            (pass && planOf.get(pass.planId)) || (user.planId && planOf.get(String(user.planId))) || fallback;
          return { _id: String(plan._id), name: plan.name, price: plan.price, isPublic: plan.isPublic };
        })(),
        /** When a paid plan running now ends; null for a plan that doesn't end */
        planEndsAt: passes.get(String(user._id))?.endsAt ?? null,
        planAssignedAt: user.planAssignedAt ?? null,
        planNote: user.planNote ?? "",
        invoices: used?.invoices ?? 0,
        invoicesThisMonth: used?.invoicesThisMonth ?? 0,
        emailsThisMonth: used?.emailsThisMonth ?? 0,
        lastInvoiceAt: used?.lastInvoiceAt ?? null,
      };
    });

    return NextResponse.json({ items, total, page, pageSize: PAGE_SIZE, totalPages });
  } catch (error: unknown) {
    console.error("Admin users error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
